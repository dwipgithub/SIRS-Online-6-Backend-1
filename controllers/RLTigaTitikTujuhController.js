import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from '../config/Database.js'
import { rlTigaTitikTujuh, rlTigaTitikTujuhDetail, getRSBerdataRL37, getDetailRSRL37, getRsIdDetailRL37 } from '../models/RLTigaTitikTujuhModel.js'
import { MAKS_RS_PER_HALAMAN, RS_PER_HALAMAN_DEFAULT, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from '../services/HalamanRS.js'
import Joi from 'joi'
import { periodeDariQuery } from '../services/Periode.js'
import {
    groupJenisKegiatan,
    groupJenisKegiatanHeader,
    jenisKegiatan,
  } from "../models/JenisKegiatanRLTigaTitikTujuhModel.js";

export const getDataRLTigaTitikTujuh2 = (req, res) => {
    rlTigaTitikTujuh.findAll({
        attributes: ['id','tahun'],
        where:{
            rs_id: req.user.rsId,
            tahun: periodeDariQuery(req.query.tahun)
        },
        
        include:{
            model: rlTigaTitikTujuhDetail,
            include: {
                model: jenisKegiatan,
                
            // include: {
            //     model: groupJenisKegiatan,
            //     include: {
            //         model: groupJenisKegiatanHeader
            //     },
            // },
            },
            // order: [[{ model: groupJenisKegiatanHeader }, 'no', 'DESC']]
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

// GET /apisirs6v2/rltigatitiktujuh?rsId=A;B;C&tahun=2026-1-01&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=.. sebagai ganti rsId)
// RL 3.7 bulanan: parameter `tahun` berisi tanggal awal bulan ("YYYY-M-01"),
// nama parameter dipertahankan seperti sebelumnya.
// Daftar RS sudah divalidasi terhadap wilayah user oleh middleware
// cekWilayahRS (req.aksesRS.kode). Pagination dihitung per RS, bukan per
// baris, agar data satu RS tidak terpotong di dua halaman (pola RL 3.2).
export const getDataRLTigaTitikTujuh = async (req, res) => {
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

    const [tahunAngka, bulanAngka] = value.tahun.split('-').map(Number)
    if (bulanAngka < 1 || bulanAngka > 12) {
        res.status(400).send({ status: false, message: '"tahun" bulan tidak valid' })
        return
    }
    const periode = `${tahunAngka}-${bulanAngka}`
    const page = value.page || 1
    const limit = value.limit || RS_PER_HALAMAN_DEFAULT

    // Daftar RS dari middleware cekWilayahRS. Fallback (sebelum middleware
    // dipasang di routes): rsId dari query, atau RS milik user sendiri.
    // Catatan: fallback ini TIDAK memvalidasi wilayah, hanya agar endpoint
    // tetap berjalan sementara.
    const kodeDipilih = req.aksesRS
        ? req.aksesRS.kode
        : String(req.query.rsId || req.user.satKerId).split(';').filter(Boolean)

    try {
        const rsBerdata = await getRSBerdataRL37(kodeDipilih, periode)
        const { urut, namaRS } = await urutkanMenurutNama(rsBerdata)
        const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)
        const rows = kodeHalaman.length ? await getDetailRSRL37(kodeHalaman, periode) : []
        const data = urutkanBarisPerRS(rows, kodeHalaman)
            .map((row) => ({ ...row, nama_rs: namaRS(row.rs_id) }))

        res.status(200).send({
            status: true,
            message: data.length ? 'data found' : 'data not found',
            data: data,
            rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
            pagination: pagination
        })
    } catch (err) {
        console.error(err)
        res.status(500).send({
            status: false,
            message: 'Gagal mengambil data RL 3.7'
        })
    }
}

// rs_id pemilik data detail RL 3.7 (id = rl_tiga_titik_tujuh_detail.id).
// Dipakai cekAksesData(...) untuk endpoint:
//   GET    /apisirs6v2/rltigatitiktujuhdetail/:id
//   PATCH  /apisirs6v2/rltigatitiktujuhdetail/:id
//   DELETE /apisirs6v2/rltigatitiktujuh/:id
export const cariRsIdRLTigaTitikTujuh = async (id) => getRsIdDetailRL37(id)

export const insertDataRLTigaTitikTujuh =  async (req, res) => {
    const schema = Joi.object({
        tahun: Joi.number().required(),
        tahunDanBulan: Joi.date().required(),
        data: Joi.array()
            .items(
                Joi.object().keys({
                    jenisKegiatanId: Joi.number().required(),
                    rmRumahSakit: Joi.number().required(),
                    rmBidan: Joi.number().required(),
                    rmPuskesmas: Joi.number().required(),
                    rmFaskesLainnya: Joi.number().required(),
                    rmHidup: Joi.number().required(),
                    rmMati: Joi.number().required(),
                    rmTotal: Joi.number().required(),
                    rnmHidup: Joi.number().required(),
                    rnmMati: Joi.number().required(),
                    rnmTotal: Joi.number().required(),
                    nrHidup: Joi.number().required(),
                    nrMati: Joi.number().required(),
                    nrTotal: Joi.number().required(),
                    dirujuk: Joi.number().required()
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
        const resultInsertHeader = await rlTigaTitikTujuh.create({
            rs_id: req.user.satKerId,
            tahun: periodeDariQuery(req.body.tahunDanBulan),
            user_id: req.user.id
        }, { transaction })

        const dataDetail = req.body.data.map((value, index) => {
            return {
                rs_id: req.user.satKerId,
                tahun: periodeDariQuery(req.body.tahunDanBulan),
                rl_tiga_titik_tujuh_id: resultInsertHeader.id,
                jenis_kegiatan_id: value.jenisKegiatanId,
                rmRumahSakit: value.rmRumahSakit,
                rmBidan: value.rmBidan,
                rmPuskesmas: value.rmPuskesmas,
                rmFaskesLainnya: value.rmFaskesLainnya,
                rmHidup: value.rmHidup,
                rmMati: value.rmMati,
                rmTotal: value.rmTotal,
                rnmHidup: value.rnmHidup,
                rnmMati: value.rnmMati,
                rnmTotal: value.rnmTotal,
                nrHidup: value.nrHidup,
                nrMati: value.nrMati,
                nrTotal: value.nrTotal,
                dirujuk: value.dirujuk,
                user_id: req.user.id
            }
        })

        const resultInsertDetail = await rlTigaTitikTujuhDetail.bulkCreate(dataDetail, { 
            transaction: transaction
            // updateOnDuplicate: [
            //     "rmRumahSakit",
            //     "rmBidan",
            //     "rmPuskesmas",
            //     "rmFaskesLainnya",
            //     "rmHidup",
            //     "rmMati",
            //     "rmTotal",
            //     "rnmHidup",
            //     "rnmMati",
            //     "rnmTotal",
            //     "nrHidup",
            //     "nrMati",
            //     "nrTotal",
            //     "dirujuk",
            // ],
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
        console.error(error)
        await transaction.rollback()
        if(error.name === 'SequelizeUniqueConstraintError'){
            res.status(400).send({
                status: false,
                message: "Duplicate Entry"
            })
        } else {
            res.status(400).send({
                status: false,
                message: error
            })
        }
    }
}

export const updateDataRLTigaTitikTujuh = async(req,res)=>{
    try{
        await rlTigaTitikTujuhDetail.update(req.body,{
            where:{
                id: req.params.id
            }
        });
        res.status(200).json({message: "RL Updated"});
    }catch(error){
        console.error(error.message);
    }
}

export const deleteDataRLTigaTitikTujuh = async(req, res) => {
    try {
        const count = await rlTigaTitikTujuhDetail.destroy({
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

export const getRLTigaTitikTujuhById = async(req,res)=>{
    rlTigaTitikTujuhDetail.findOne({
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
// Tab SATUSEHAT RL 3.7 (lihat services/SatuSehatRL.js untuk alur lengkap)
// API: {{base_url}}/rl37?bulan_laporan=YYYY-MM&organization_id=..
//      -> data.tahun, data.bulan, data.pelayanan_neonatal_bayi_balita[]
// Tabel rl_tiga_titik_tujuh_satusehat: kunci unik (bulan_laporan, organization_id,
// nama_kegiatan) -> upsert; bulan_laporan DATE (tanggal 1); kolom tahun diisi
// dari data.tahun.
// ===================================================================
const KOLOM_SATUSEHAT_RL37 = [
  "rujukan_medis_rumah_sakit",
  "rujukan_medis_bidan",
  "rujukan_medis_puskesmas",
  "rujukan_medis_faskes_lainnya",
  "rujukan_medis_jumlah_hidup",
  "rujukan_medis_jumlah_mati",
  "rujukan_medis_total",
  "rujukan_non_medis_jumlah_hidup",
  "rujukan_non_medis_jumlah_mati",
  "rujukan_non_medis_total",
  "non_rujukan_jumlah_hidup",
  "non_rujukan_jumlah_mati",
  "non_rujukan_total",
  "dirujuk",
];
const satuSehatRL37 = buatSatuSehatRL({
  kode: "rl37",
  label: "RL 3.7",
  path: "/rl37",
  paramBulan: "bulan_laporan",
  paramOrg: "organization_id",
  daftar: (data) =>
    (data.pelayanan_neonatal_bayi_balita || []).map((x) => ({ ...x, tahun: data.tahun })),
  tabel: "rl_tiga_titik_tujuh_satusehat",
  kolomBulan: "bulan_laporan",
  kolomOrg: "organization_id",
  teks: [["nama_kegiatan", "nama_kegiatan"]],
  angka: [
    ["tahun", "tahun", (x) => x.tahun],
    ...KOLOM_SATUSEHAT_RL37.map((n) => [n, n, (x) => x[n]]),
  ],
  kunci: ["nama_kegiatan"],
});
export const getRLTigaTitikTujuhSatuSehat = satuSehatRL37.getTersimpan;
export const getPratinjauRLTigaTitikTujuhSatuSehat = satuSehatRL37.getPratinjau;
export const simpanRLTigaTitikTujuhSatuSehat = satuSehatRL37.simpan;
