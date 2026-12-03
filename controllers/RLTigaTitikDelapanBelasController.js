import { databaseSIRS } from '../config/Database.js'
import { show, rlTigaTitikDelapanBelas, rlTigaTitikDelapanBelasDetail, getRSBerdata, getDetailRS, getTotalRS, getRsIdDetailRL318 } from '../models/RLTigaTitikDelapanBelasModel.js'
import { MAKS_RS_PER_HALAMAN, RS_PER_HALAMAN_DEFAULT, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from '../services/HalamanRS.js'
import Joi from 'joi'


// GET /apisirs6v2/rltigatitikdelapanbelas?rsId=A;B;C&periode=2026&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=.. sebagai ganti rsId)
// RL tahunan: `periode` = tahun. Daftar RS sudah divalidasi terhadap wilayah
// user oleh middleware cekWilayahRS (req.aksesRS.kode). Pola sama dengan
// RL 3.2: pagination dihitung per RS (bukan per baris) agar data satu RS
// tidak terpotong di dua halaman; total dihitung di database untuk seluruh
// RS terpilih.
export const getRLTigaTitikDelapanBelas = async (req, res) => {
    const schema = Joi.object({
        rsId: Joi.string(),
        semuaWilayah: Joi.string().valid('0', '1'),
        provinsiId: Joi.string(),
        kabKotaId: Joi.string(),
        periode: Joi.number().integer().required(),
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
    const limit = value.limit || RS_PER_HALAMAN_DEFAULT
    const tahun = value.periode
    // Sumber utama: req.aksesRS dari middleware cekWilayahRS.
    // Cadangan (hanya bila middleware belum terpasang di routes): pakai
    // rsId dari query, atau kode RS user sendiri.
    const kodeDipilih = req.aksesRS
        ? req.aksesRS.kode
        : String(req.query.rsId || req.user.satKerId).split(';').filter(Boolean)

    if (!kodeDipilih.length) {
        res.status(400).send({ status: false, message: 'Rumah sakit belum dipilih' })
        return
    }

    try {
        const [rsBerdata, total] = await Promise.all([
            getRSBerdata(kodeDipilih, tahun),
            getTotalRS(kodeDipilih, tahun)
        ])

        const { urut, namaRS } = await urutkanMenurutNama(rsBerdata)
        const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)
        const rows = kodeHalaman.length ? await getDetailRS(kodeHalaman, tahun) : []
        const data = urutkanBarisPerRS(rows, kodeHalaman)
            .map((row) => ({ ...row, nama_rs: namaRS(row.rs_id) }))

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
            message: 'Gagal mengambil data RL 3.18'
        })
    }
}

// rs_id pemilik data detail (untuk middleware cekAksesData pada endpoint ber-:id)
export const cariRsIdRLTigaTitikDelapanBelas = async (id) => getRsIdDetailRL318(id)

export const showRLTigaTitikDelapanBelas = (req, res) => {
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

export const insertDataRLTigaTitikDelapanBelas =  async (req, res) => {
    const schema = Joi.object({
        // periodeBulan: Joi.number().greater(0).less(13).required(),
        periodeTahun: Joi.number().greater(2022).required(),
        data: Joi.array()
            .items(
                Joi.object().keys({
                    golonganObatId: Joi.number(),
                    rawatJalan: Joi.number().min(0),
                    igd: Joi.number().min(0),
                    rawatInap: Joi.number().min(0)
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

    // const periodeBulan = String(req.body.periodeBulan)
    const periode = String(req.body.periodeTahun)
    // const periode = periodeTahun

    const transaction = await databaseSIRS.transaction()
    try {
        const resultInsertHeader = await rlTigaTitikDelapanBelas.create({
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
                rl_tiga_titik_delapan_belas_id: resultInsertHeader.id,
                golongan_obat_id: value.golonganObatId,
                rawat_jalan: value.rawatJalan,
                igd: value.igd,
                rawat_inap: value.rawatInap,
                user_id: req.user.id
            }
        })

        await rlTigaTitikDelapanBelasDetail.bulkCreate(dataDetail, { 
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

export const updateRLTigaTitikDelapanBelas = async(req,res)=>{
    // console.log(req)
    try{
        const update = await rlTigaTitikDelapanBelasDetail.update(
            {
                // rl_tiga_titik_tujuh_belas_id: resultInsertHeader.id,
                golongan_obat_id: req.body.golonganObatId,
                rawat_jalan: req.body.rawatJalan,
                igd: req.body.igd,
                rawat_inap: req.body.rawatInap,
                // rs_id: req.user.rsId,
                // periode: req.body.periode,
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

export const deleteRLTigaTitikDelapanBelas = async(req, res) => {
    try {
        const count = await rlTigaTitikDelapanBelasDetail.destroy({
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