import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from '../config/Database.js'
import { show, rlTigaTitikSembilan, rlTigaTitikSembilanDetail, getRSBerdataRL39, getDetailRSRL39, getTotalRSRL39, getRsIdDetailRL39 } from '../models/RLTigaTitikSembilanModel.js'
import Joi from 'joi'
import joiDate from "@joi/date"
import { periodeAwalBulan } from '../services/Periode.js'
import { MAKS_RS_PER_HALAMAN, RS_PER_HALAMAN_DEFAULT, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from '../services/HalamanRS.js'
// import { jenisKegiatan } from '../../models/RLTigaTitikSembilanJenisKegiatanModel.js'


// GET /apisirs6v2/rltigatitiksembilan?rsId=A;B;C&periode=2026-1&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=..)
// Daftar RS divalidasi terhadap wilayah user oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS, bukan per baris, agar data
// satu RS tidak terpotong di dua halaman. Total dihitung untuk seluruh RS
// terpilih.
export const getRLTigaTitikSembilan = async (req, res) => {
    const joi = Joi.extend(joiDate)

    const schema = joi.object({
        rsId: joi.string(),
        semuaWilayah: joi.string().valid('0', '1'),
        provinsiId: joi.string(),
        kabKotaId: joi.string(),
        periode: joi.date().format("YYYY-M").required(),
        page: joi.number().integer().min(1),
        limit: joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN)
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
    const limit = value.limit || RS_PER_HALAMAN_DEFAULT
    const periode = req.query.periode
    // Sementara (sebelum middleware cekWilayahRS dipasang di routes):
    // tanpa req.aksesRS hanya satu RS — rsId dari query atau RS milik user.
    const kodeDipilih = req.aksesRS
        ? req.aksesRS.kode
        : [String(req.query.rsId || req.user.satKerId)]

    try {
        const [rsBerdata, total] = await Promise.all([
            getRSBerdataRL39(kodeDipilih, periode),
            getTotalRSRL39(kodeDipilih, periode)
        ])

        const { urut, namaRS } = await urutkanMenurutNama(rsBerdata)
        const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)
        const rows = kodeHalaman.length ? await getDetailRSRL39(kodeHalaman, periode) : []
        const data = urutkanBarisPerRS(rows, kodeHalaman)
            .map((row) => ({ ...row, rs_id: String(row.rs_id), nama_rs: namaRS(row.rs_id) }))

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
            message: 'Gagal mengambil data RL 3.9'
        })
    }
}

// Untuk middleware cekAksesData pada endpoint ber-:id
// (GET/PATCH/DELETE /apisirs6v2/rltigatitiksembilan/:id; id = id baris detail).
// Mengembalikan rs_id pemilik data, atau null bila tidak ada.
export const cariRsIdRLTigaTitikSembilan = async (id) => getRsIdDetailRL39(id)

export const showRLTigaTitikSembilan = (req, res) => {
    show(req.params.id, (err, results) => {
        if (err) {
            res.status(422).send({
                status: false,
                message: err
            })
            return
        }

        const message = results.length ? 'data found' : 'data not found'
        const data = results.length ? results[0] : null

        res.status(200).send({
            status: true,
            message: message,
            data: data
        })
    })
}

export const insertRLTigaTitikSembilan =  async (req, res) => {
    const schema = Joi.object({
        periodeBulan: Joi.number().greater(0).less(13).required(),
        periodeTahun: Joi.number().greater(2022).required(),
        data: Joi.array()
            .items(
                Joi.object().keys({
                    jenisKegiatanId: Joi.number().required(),

                    jumlah: Joi.number().required(),
                    // rlTigaTitikSembilanGroupJenisKegiatanId: Joi.number().required()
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

    const periodeBulan = String(req.body.periodeBulan)
    const periodeTahun = String(req.body.periodeTahun)
    const periode = periodeAwalBulan(req.body.periodeTahun, req.body.periodeBulan)

    const transaction = await databaseSIRS.transaction()
    try {
        const resultInsertHeader = await rlTigaTitikSembilan.create({
            rs_id: req.user.satKerId,
            periode: periode,
            user_id: req.user.id
        }, { 
            transaction: transaction
        })

        const dataDetail = req.body.data.map((value, index) => {
            return {
                rs_id: req.user.satKerId,
                periode: periode,
                rl_tiga_titik_sembilan_id: resultInsertHeader.id,
                jenis_kegiatan_id: value.jenisKegiatanId,
               
                jumlah: value.jumlah,
                // rl_tiga_titik_sembilan_group_jenis_kegiatan_id: value.rlTigaTitikSembilanGroupJenisKegiatanId,
                user_id: req.user.id
            }
        })

        await rlTigaTitikSembilanDetail.bulkCreate(dataDetail, { 
            transaction: transaction
        })
        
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

export const updateRLTigaTitikSembilan = async(req,res)=>{
    try{
        const update = await rlTigaTitikSembilanDetail.update(
            {
                
                jumlah: req.body.jumlah,
                
                user_id: req.user.id
            },
            {
                where:{
                    id: req.params.id,
                    rs_id: req.user.satKerId
            }
        });
        res.status(200).json({
            status: true,
            message: update
        });
    }catch(error){
        console.error(error.message);
    }
}

export const deleteRLTigaTitikSembilan = async(req, res) => {
    try {
        const count = await rlTigaTitikSembilanDetail.destroy({
            where: {
                id: req.params.id,
                rs_id: req.user.satKerId
            }
        })
        if (count == 0) {
            res.status(404).send({
                status: true,
                message: "Data Not Found",
                data: {
                    'deleted_rows': count
                }
            })
        } else {
            res.status(201).send({
                status: true,
                message: "data deleted successfully",
                data: {
                    'deleted_rows': count
                }
            })
        }
    } catch (error) {
        res.status(404).send({
            status: false,
            message: error
        })
    }
}
// ===================================================================
// Tab SATUSEHAT RL 3.9 (lihat services/SatuSehatRL.js untuk alur lengkap)
// API: {{base_url}}/rl39?bulan_laporan=YYYY-MM&organization_id=..
//      -> data.jenis_pemeriksaan_kategori[] { label, jumlah }
// label "Induk" = jumlah rinciannya ("Induk.Rincian"); baris "TOTAL" tidak dipakai.
// Tabel rl_tiga_titik_sembilan_satusehat TANPA kunci unik -> mode "ganti".
// ===================================================================
const satuSehatRL39 = buatSatuSehatRL({
  kode: "rl39",
  label: "RL 3.9",
  path: "/rl39",
  paramBulan: "bulan_laporan",
  paramOrg: "organization_id",
  daftar: (data) =>
    (data.jenis_pemeriksaan_kategori || []).map((x) => ({ jenis_kegiatan: x.label, jumlah: x.jumlah })),
  saring: (x) => String(x.jenis_kegiatan || "").toUpperCase() !== "TOTAL",
  tabel: "rl_tiga_titik_sembilan_satusehat",
  kolomBulan: "bulan_laporan",
  kolomOrg: "organization_id",
  teks: [["jenis_kegiatan", "jenis_kegiatan"]],
  angka: [["jumlah", "jumlah", (x) => x.jumlah]],
  kunci: ["jenis_kegiatan"],
  modeSimpan: "ganti",
});
export const getRLTigaTitikSembilanSatuSehat = satuSehatRL39.getTersimpan;
export const getPratinjauRLTigaTitikSembilanSatuSehat = satuSehatRL39.getPratinjau;
export const simpanRLTigaTitikSembilanSatuSehat = satuSehatRL39.simpan;
