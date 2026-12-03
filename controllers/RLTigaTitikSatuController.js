import { show, rlTigaTitikDuaDetail, getRSBerdataRL31, getIndikatorRS } from '../models/RLTigaTitikSatuModel.js'
import { MAKS_RS_PER_HALAMAN, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from '../services/HalamanRS.js'
import Joi from 'joi'
import joiDate from "@joi/date"

// export const getRLTigaTitikSatu = (req, res) => {
//     const joi = Joi.extend(joiDate) 

//     const schema = joi.object({
//         provId: joi.string(),
//         KabKotId: joi.string(),
//         rsId: joi.string(),
//         periode: joi.date().format("YYYY-M"),
//         page: joi.number(),
//         limit: joi.number()
//     })

//     const { error, value } =  schema.validate(req.query)

//     if (error) {
//         res.status(400).send({
//             status: false,
//             message: error.details[0].message
//         })
//         return
//     }

//     get(req, (err, results) => {
//         const message = results.length ? 'data found' : 'data not found'
//         res.status(200).send({
//             status: true,
//             message: message,
//             data: results
//         })
//     })
// }

// GET /apisirs6v2/rltigatitiksatu?rsId=A;B;C&periode=2026-1&page=1&limit=10
// atau ?semuaWilayah=1&provinsiId=..|kabKotaId=..&periode=..
// Indikator RL 3.1 dihitung dari data RL 3.2, hasilnya per RS per kelompok
// jenis pelayanan. Daftar RS sudah divalidasi wilayahnya oleh middleware
// cekWilayahRS (req.aksesRS.kode). Pagination dihitung per RS (bukan per
// baris) agar indikator satu RS tidak terpotong di dua halaman.
export const getRLTigaTitikSatu = async (req, res) => {
    const joi = Joi.extend(joiDate);

    const schema = joi.object({
        rsId: joi.string(),
        semuaWilayah: joi.string().valid('0', '1'),
        provinsiId: joi.string(),
        kabKotaId: joi.string(),
        periode: joi.date().format("YYYY-M").required(),
        page: joi.number().integer().min(1),
        limit: joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN)
    });

    const { error, value } = schema.validate(req.query);

    if (error) {
        return res.status(400).send({
            status: false,
            message: error.details[0].message
        });
    }

    const page = value.page || 1
    const limit = value.limit || 10
    const periode = req.query.periode
    // Daftar RS dari middleware cekWilayahRS. Cadangan (bila middleware belum
    // dipasang di routes): satu RS dari query rsId, atau RS milik user.
    const kodeDipilih = req.aksesRS
        ? req.aksesRS.kode
        : [String(req.query.rsId || req.user.satKerId)]

    try {
        const rsBerdata = await getRSBerdataRL31(kodeDipilih, periode)
        const { urut, namaRS } = await urutkanMenurutNama(rsBerdata)
        const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)
        const rows = kodeHalaman.length ? await getIndikatorRS(kodeHalaman, periode) : []
        const data = urutkanBarisPerRS(rows, kodeHalaman)
            .map((row) => ({
                ...row,
                nama_rs: namaRS(row.rs_id),
                // nama lama (kolom db_fasyankes) dipertahankan agar kompatibel
                RUMAH_SAKIT: namaRS(row.rs_id)
            }))

        res.status(200).send({
            status: true,
            message: data.length ? 'data found' : 'data not found',
            data: data,
            rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
            pagination: pagination
        });
    } catch (err) {
        console.error(err)
        res.status(500).send({
            status: false,
            message: "Terjadi kesalahan pada server"
        });
    }
};

// rs_id pemilik baris RL 3.2 (dipakai cekAksesData untuk /rltigatitiksatu/:id)
export const cariRsIdRL31 = async (id) => {
    const row = await rlTigaTitikDuaDetail.findByPk(id, { attributes: ['rs_id'] })
    return row ? row.rs_id : null
}


export const showRLTigaTitikSatu = (req, res) => {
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
