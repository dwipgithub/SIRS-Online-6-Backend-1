import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from '../config/Database.js'
import { rlTigaTitikLimaHeader, rlTigaTitikLimaDetail, jenisKegiatan } from '../models/RLTigaTitikLimaModel.js'
import Joi from 'joi'
import { periodeDariQuery } from '../services/Periode.js'
import { QueryTypes } from 'sequelize'
import { MAKS_RS_PER_HALAMAN, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from '../services/HalamanRS.js'

// Kolom angka RL 3.5
const KOLOM_ANGKA_RL35 = [
    'kunjungan_pasien_dalam_kabkota_laki',
    'kunjungan_pasien_luar_kabkota_laki',
    'kunjungan_pasien_dalam_kabkota_perempuan',
    'kunjungan_pasien_luar_kabkota_perempuan',
    'total_kunjungan'
]

// Baris khusus yang tidak ikut dijumlah (sama dengan logika frontend):
// 66 = rata-rata hari poliklinik buka (pembagi), 77 = rata-rata, 99 = total,
// 35 dipertahankan dari logika sebelumnya.
const JENIS_KEGIATAN_KHUSUS = [35, 66, 77, 99]

// GET /apisirs6v2/rltigatitiklima?rsId=A;B;C&tahun=2026-1-01&page=1&limit=10
// atau ?semuaWilayah=1&provinsiId=..|kabKotaId=..&tahun=..
// Parameter `tahun` berisi tanggal awal bulan periode (nama lama dipertahankan).
// Daftar RS sudah divalidasi wilayahnya oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS. `data` berisi baris detail
// (satu baris per RS per jenis kegiatan) lengkap dengan rs_id & nama_rs.
export const getDataRLTigaTitikLima = async (req, res) => {
    const schema = Joi.object({
        rsId: Joi.string(),
        semuaWilayah: Joi.string().valid('0', '1'),
        provinsiId: Joi.string(),
        kabKotaId: Joi.string(),
        tahun: Joi.string().pattern(/^\d{4}-\d{1,2}(-\d{1,2})?$/).required(),
        page: Joi.number().integer().min(1),
        limit: Joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN)
    })

    const { error, value } = schema.validate(req.query)
    if (error) {
        res.status(400).send({
            status: false,
            message: error.details[0].message
        })
        return
    }

    const page = value.page || 1
    const limit = value.limit || 10
    const periode = periodeDariQuery(value.tahun) // "YYYY-MM-01"
    // Daftar RS dari middleware cekWilayahRS. Cadangan (bila middleware belum
    // dipasang di routes): satu RS dari query rsId, atau RS milik user.
    const kodeDipilih = req.aksesRS
        ? req.aksesRS.kode
        : [String(req.query.rsId || req.user.satKerId)]

    try {
        const [rsBerdata, totalRows] = await Promise.all([
            databaseSIRS.query(
                'SELECT DISTINCT rs_id FROM rl_tiga_titik_lima_detail ' +
                'WHERE rs_id IN ( ? ) AND tahun = ? ORDER BY rs_id',
                { type: QueryTypes.SELECT, replacements: [kodeDipilih, periode] }
            ),
            // Total seluruh RS terpilih (tidak terpengaruh pagination)
            databaseSIRS.query(
                'SELECT ' +
                KOLOM_ANGKA_RL35.map((k) => `COALESCE(SUM(${k}), 0) AS ${k}`).join(', ') +
                ' FROM rl_tiga_titik_lima_detail ' +
                'WHERE rs_id IN ( ? ) AND tahun = ? AND jenis_kegiatan_id NOT IN ( ? )',
                { type: QueryTypes.SELECT, replacements: [kodeDipilih, periode, JENIS_KEGIATAN_KHUSUS] }
            )
        ])

        const { urut, namaRS } = await urutkanMenurutNama(rsBerdata.map((r) => String(r.rs_id)))
        const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)

        const rows = kodeHalaman.length
            ? await rlTigaTitikLimaDetail.findAll({
                where: { rs_id: kodeHalaman, tahun: periode }, // array -> IN (...)
                include: { model: jenisKegiatan },
                order: [['rs_id', 'ASC'], ['jenis_kegiatan_id', 'ASC']]
            })
            : []

        const data = urutkanBarisPerRS(rows.map((r) => r.toJSON()), kodeHalaman)
            .map((r) => ({ ...r, nama_rs: namaRS(r.rs_id) }))

        const total = {}
        KOLOM_ANGKA_RL35.forEach((k) => { total[k] = Number(totalRows[0] ? totalRows[0][k] : 0) })

        res.status(200).send({
            status: true,
            message: data.length ? 'data found' : 'data not found',
            data: data,
            rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
            total: total,
            pagination: pagination
        })
    } catch (err) {
        console.error(err)
        res.status(500).send({
            status: false,
            message: 'Gagal mengambil data RL 3.5'
        })
    }
}

// rs_id pemilik baris detail RL 3.5. Dipakai cekAksesData untuk
// /rltigatitiklimadetail/:id (GET, PATCH) dan /rltigatitiklima/:id (DELETE)
export const cariRsIdRL35 = async (id) => {
    const row = await rlTigaTitikLimaDetail.findByPk(id, { attributes: ['rs_id'] })
    return row ? row.rs_id : null
}

export const insertDataRLTigaTitikLima =  async (req, res) => {
    const schema = Joi.object({
        tahun: Joi.number().required(),
        tahunDanBulan: Joi.date().required(),
        data: Joi.array()
            .items(
                Joi.object().keys({
                    jenisKegiatanId: Joi.number().required(),
                    kunjungan_pasien_dalam_kabkota_laki: Joi.number().required(),
                    kunjungan_pasien_luar_kabkota_laki: Joi.number().required(),
                    kunjungan_pasien_luar_kabkota_perempuan: Joi.number().required(),
                    kunjungan_pasien_dalam_kabkota_perempuan: Joi.number().required(),
                    total_kunjungan: Joi.number().required()
                }).required()
            ).required()
    })

    const { error, value } =  schema.validate(req.body)
    if (error) {
        res.status(404).send({
            status: false,
            message: error.details[0].message
        })
        return
    }

    let transaction
    try {
        transaction = await databaseSIRS.transaction()
        const resultInsertHeader = await rlTigaTitikLimaHeader.create({
            rs_id: req.user.satKerId,
            tahun: periodeDariQuery(req.body.tahunDanBulan),
            user_id: req.user.id
        }, { transaction })

        const dataDetail = req.body.data.map((value, index) => {
            return {
                rs_id: req.user.satKerId,
                tahun: periodeDariQuery(req.body.tahunDanBulan),
                rl_tiga_titik_lima_id: resultInsertHeader.id,
                jenis_kegiatan_id: value.jenisKegiatanId,
                kunjungan_pasien_dalam_kabkota_laki : value.kunjungan_pasien_dalam_kabkota_laki,
                kunjungan_pasien_luar_kabkota_perempuan : value.kunjungan_pasien_luar_kabkota_perempuan,
                kunjungan_pasien_dalam_kabkota_perempuan: value.kunjungan_pasien_dalam_kabkota_perempuan,
                kunjungan_pasien_luar_kabkota_laki: value.kunjungan_pasien_luar_kabkota_laki,
                total_kunjungan: value.total_kunjungan,
                user_id: req.user.id
            }
        })

        const resultInsertDetail = await rlTigaTitikLimaDetail.bulkCreate(dataDetail, { 
            transaction,
            updateOnDuplicate: [
                "kunjungan_pasien_dalam_kabkota_laki",   
                "kunjungan_pasien_luar_kabkota_laki",   
                "kunjungan_pasien_luar_kabkota_perempuan",   
                "kunjungan_pasien_dalam_kabkota_perempuan", 
                "total_kunjungan",
            ],
        })
        // console.log(resultInsertDetail[0].id)
        await transaction.commit()
        res.status(201).send({
            status: true,
            message: "data created",
            data: {
                id: resultInsertHeader.id
            }
        })
    } catch (error) {
        // console.log(error)
        res.status(400).send({
            status: false,
            message: "data not created",
            error: "duplicate data"
        })
        if (transaction) {
            await transaction.rollback()
        }
    }
}

export const updateDataRLTigaTitikLima = async(req,res)=>{
    try{
        await rlTigaTitikLimaDetail.update(req.body,{
            where:{
                id: req.params.id
            }
        });
        res.status(200).json({message: "RL Updated"});
    }catch(error){
        console.error(error.message);
    }
}

export const deleteDataRLTigaTitikLima = async(req, res) => {
    try {
        const count = await rlTigaTitikLimaDetail.destroy({
            where: {
                id: req.params.id
            }
        })
        res.status(201).send({
            status: true,
            message: "data deleted successfully",
            data: {
                'deleted_rows': count
            }
        })
    } catch (error) {
        res.status(404).send({
            status: false,
            message: error
        })
    }
}

export const getRLTigaTitikLimaById = async(req,res)=>{
    rlTigaTitikLimaDetail.findOne({
        where:{
            id:req.params.id
        },
        include:{
            model: jenisKegiatan
        }
    })
    .then((results) => {
        res.status(200).send({
            status: true,
            message: "data found",
            data: results
        })
    })
    .catch((err) => {
        res.status(422).send({
            status: false,
            message: err
        })
        return
    })
}
// ===================================================================
// Tab SATUSEHAT RL 3.5 (lihat services/SatuSehatRL.js untuk alur lengkap)
// API: {{base_url}}/rl35?month=YYYY-MM&organization_id=..  -> data.visits[]
// Tabel rl_tiga_titik_lima_satusehat: kunci unik (bulan_laporan, organization_id,
// jenis_kegiatan) -> upsert; bulan_laporan bertipe DATE (tanggal 1).
// ===================================================================
const kunjungan = (bagian, jk) => (x) => (x[bagian] || {})[jk];
const satuSehatRL35 = buatSatuSehatRL({
  kode: "rl35",
  label: "RL 3.5",
  path: "/rl35",
  paramBulan: "month",
  paramOrg: "organization_id",
  daftar: (data) => data.visits,
  saring: (x) => String(x.jenis_kegiatan || "").toUpperCase() !== "TOTAL",
  tabel: "rl_tiga_titik_lima_satusehat",
  kolomBulan: "bulan_laporan",
  kolomOrg: "organization_id",
  teks: [["jenis_kegiatan", "jenis_kegiatan"]],
  angka: [
    ["kunjungan_dalam_kab_kota_laki_laki", "kunjungan_dalam_kab_kota_laki_laki", kunjungan("kunjungan_dalam_kab_kota", "laki_laki")],
    ["kunjungan_dalam_kab_kota_perempuan", "kunjungan_dalam_kab_kota_perempuan", kunjungan("kunjungan_dalam_kab_kota", "perempuan")],
    ["kunjungan_luar_kab_kota_laki_laki", "kunjungan_luar_kab_kota_laki_laki", kunjungan("kunjungan_luar_kab_kota", "laki_laki")],
    ["kunjungan_luar_kab_kota_perempuan", "kunjungan_luar_kab_kota_perempuan", kunjungan("kunjungan_luar_kab_kota", "perempuan")],
    ["total_kunjungan", "total_kunjungan", (x) => x.total_kunjungan],
    ["rata_rata_kunjungan_perhari", "rata_rata_kunjungan_perhari", (x) => x.rata_rata_kunjungan_perhari],
  ],
  kunci: ["jenis_kegiatan"],
});
export const getRLTigaTitikLimaSatuSehat = satuSehatRL35.getTersimpan;
export const getPratinjauRLTigaTitikLimaSatuSehat = satuSehatRL35.getPratinjau;
export const simpanRLTigaTitikLimaSatuSehat = satuSehatRL35.simpan;
