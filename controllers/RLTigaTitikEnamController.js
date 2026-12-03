import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from '../config/Database.js'
import { rlTigaTitikEnamHeader, rlTigaTitikEnamDetail, jenisKegiatan, getRSBerdataRL36, getDetailRSRL36, getTotalRSRL36, getRsIdDetailRL36 } from '../models/RLTigaTitikEnamModel.js'
import { MAKS_RS_PER_HALAMAN, RS_PER_HALAMAN_DEFAULT, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from '../services/HalamanRS.js'
import Joi from 'joi'
import { periodeDariQuery } from '../services/Periode.js'

// GET /apisirs6v2/rltigatitikenam?rsId=A;B;C&tahun=2026-1-01&page=1&limit=10
//   (atau semuaWilayah=1&provinsiId=..|kabKotaId=.. menggantikan rsId)
// RL 3.6 bulanan: parameter `tahun` berisi tanggal awal bulan ("YYYY-M-01");
// nama parameter dipertahankan seperti sebelumnya. "YYYY-M" juga diterima.
// Daftar RS sudah divalidasi terhadap wilayah user oleh middleware
// cekWilayahRS (req.aksesRS.kode). Pagination dihitung per RS, bukan per
// baris, agar data satu RS tidak terpotong di dua halaman (pola RL 3.2).
// Respons: data = baris detail (dengan rs_id & nama_rs) terurut per RS,
// rumahSakit = RS di halaman ini, total = jumlah seluruh RS terpilih.
export const getDataRLTigaTitikEnam = async (req, res) => {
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
        res.status(400).send({ status: false, message: '"tahun" berisi bulan yang tidak valid' })
        return
    }
    const periode = `${tahunAngka}-${bulanAngka}`
    const page = value.page || 1
    const limit = value.limit || RS_PER_HALAMAN_DEFAULT

    // Daftar RS dari middleware cekWilayahRS. Fallback SEMENTARA (sebelum
    // middleware dipasang di routes): peran RS hanya RS sendiri; peran lain
    // memakai rsId dari query (dipisah ";"). Fallback ini TIDAK memvalidasi
    // wilayah — hanya agar endpoint tetap berjalan.
    const kodeDipilih = req.aksesRS
        ? req.aksesRS.kode
        : (Number(req.user.jenisUserId) === 4
            ? [String(req.user.satKerId)]
            : String(req.query.rsId || req.user.satKerId).split(';').filter(Boolean))

    try {
        const [rsBerdata, total] = await Promise.all([
            getRSBerdataRL36(kodeDipilih, periode),
            getTotalRSRL36(kodeDipilih, periode)
        ])
        const { urut, namaRS } = await urutkanMenurutNama(rsBerdata)
        const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)
        const rows = kodeHalaman.length ? await getDetailRSRL36(kodeHalaman, periode) : []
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
            message: 'Gagal mengambil data RL 3.6'
        })
    }
}

// rs_id pemilik data detail RL 3.6 (id = rl_tiga_titik_enam_detail.id),
// null bila tidak ada. Dipakai cekAksesData(...) untuk endpoint:
//   GET    /apisirs6v2/rltigatitikenamdetail/:id
//   PATCH  /apisirs6v2/rltigatitikenamdetail/:id
//   DELETE /apisirs6v2/rltigatitikenam/:id
export const cariRsIdRLTigaTitikEnam = async (id) => getRsIdDetailRL36(id)

export const insertDataRLTigaTitikEnam =  async (req, res) => {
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

    const transaction = await databaseSIRS.transaction()
    try {
        const resultInsertHeader = await rlTigaTitikEnamHeader.create({
            rs_id: req.user.satKerId,
            tahun: periodeDariQuery(req.body.tahunDanBulan),
            user_id: req.user.id
        }, { 
            transaction: transaction 
        })

        const dataDetail = req.body.data.map((value, index) => {
            return {
                rs_id: req.user.satKerId,
                tahun: periodeDariQuery(req.body.tahunDanBulan),
                rl_tiga_titik_enam_id: resultInsertHeader.id,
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

        const resultInsertDetail = await rlTigaTitikEnamDetail.bulkCreate(dataDetail, { 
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

export const updateDataRLTigaTitikEnam = async(req,res)=>{
    try{
        await rlTigaTitikEnamDetail.update(req.body,{
            where:{
                id: req.params.id
            }
        });
        res.status(200).json({message: "RL Updated"});
    }catch(error){
        console.error(error.message);
    }
}

export const deleteDataRLTigaTitikEnam = async(req, res) => {
    try {
        const count = await rlTigaTitikEnamDetail.destroy({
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

export const getRLTigaTitikEnamById = async(req,res)=>{
    rlTigaTitikEnamDetail.findOne({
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
// Tab SATUSEHAT RL 3.6 (lihat services/SatuSehatRL.js untuk alur lengkap)
// API: {{base_url}}/rl36?bulan_laporan=YYYY-MM&organization_id=..
// Respons bersarang: pelayanan_kebidanan[].detail_kegiatan[] -> diratakan menjadi
// satu baris per nama_kegiatan (jenis_kegiatan induk ikut disimpan).
// Tabel rl_tiga_titik_enam_satusehat: kunci unik (bulan_laporan, organization_id,
// jenis_kegiatan, nama_kegiatan) -> upsert; bulan_laporan DATE (tanggal 1).
// ===================================================================
const satuSehatRL36 = buatSatuSehatRL({
  kode: "rl36",
  label: "RL 3.6",
  path: "/rl36",
  paramBulan: "bulan_laporan",
  paramOrg: "organization_id",
  daftar: (data) =>
    (data.pelayanan_kebidanan || []).flatMap((jenis) =>
      (jenis.detail_kegiatan || []).map((d) => ({ ...d, jenis_kegiatan: jenis.jenis_kegiatan }))
    ),
  tabel: "rl_tiga_titik_enam_satusehat",
  kolomBulan: "bulan_laporan",
  kolomOrg: "organization_id",
  teks: [
    ["jenis_kegiatan", "jenis_kegiatan"],
    ["nama_kegiatan", "nama_kegiatan"],
  ],
  angka: [
    "rujukan_rs",
    "rujukan_bidan",
    "rujukan_puskesmas",
    "rujukan_faskes_lain",
    "non_medis",
    "non_rujukan",
    "dirujuk",
    "hidup",
    "mati",
  ].map((n) => [n, n, (x) => x[n]]),
  kunci: ["jenis_kegiatan", "nama_kegiatan"],
});
export const getRLTigaTitikEnamSatuSehat = satuSehatRL36.getTersimpan;
export const getPratinjauRLTigaTitikEnamSatuSehat = satuSehatRL36.getPratinjau;
export const simpanRLTigaTitikEnamSatuSehat = satuSehatRL36.simpan;
