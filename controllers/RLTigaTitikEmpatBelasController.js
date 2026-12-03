import { databaseSIRS } from "../config/Database.js";
import Joi from "joi";
import joiDate from "@joi/date"
import { rlTigaTitikEmpatBelas, rlTigaTitikEmpatBelasDetail } from "../models/RLTigaTitikEmpatBelasModel.js";
import { RLTigaTitikEmpatBelasJenisKegiatan } from "../models/RLTigaTitikEmpatBelasJenisKegiatanModel.js";
import { periodeDariQuery } from "../services/Periode.js"
import { getRSBerdataRL314, getDetailRSRL314, getTotalRSRL314, getRsIdDetailRL314 } from "../models/RLTigaTitikEmpatBelasModel.js";
import { MAKS_RS_PER_HALAMAN, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from "../services/HalamanRS.js"

// GET /apisirs6v2/rltigatitikempatbelas?rsId=A;B;C&tahun=2026-1-01&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=.. sebagai pengganti rsId)
// Daftar RS diambil dari req.aksesRS.kode yang sudah divalidasi wilayahnya oleh
// middleware cekWilayahRS (peran RS otomatis hanya RS sendiri). Pagination
// dihitung per RS (bukan per baris) agar data satu RS tidak terpotong.
// Bentuk tiap baris `data` sama dengan sebelumnya (id, rl_tiga_titik_empat_belas_id,
// jumlah, rl_tiga_titik_empat_belas_jenis_kegiatan{id,no,nama}) ditambah rs_id & nama_rs.
export const getDataRLTigaTitikEmpatBelasDetailKegiatan = async (req, res) => {
  const joi = Joi.extend(joiDate)
  const schema = joi.object({
    rsId: joi.string(),
    semuaWilayah: joi.string().valid('0', '1'),
    provinsiId: joi.string(),
    kabKotaId: joi.string(),
    tahun: joi.date().required(), // periode bulanan, mis. "2026-1-01"
    page: joi.number().integer().min(1),
    limit: joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN)
  })
  const { error, value } = schema.validate(req.query);
  if (error) {
    res.status(400).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  const page = value.page || 1
  const limit = value.limit || 10
  const periode = periodeDariQuery(req.query.tahun)
  // Fallback sementara bila middleware cekWilayahRS belum dipasang di routes:
  // peran RS selalu memakai kode RS sendiri, peran lain memakai rsId dari query.
  const kodeDipilih = req.aksesRS
    ? req.aksesRS.kode
    : req.user.jenisUserId == 4
      ? [String(req.user.satKerId)]
      : String(req.query.rsId || req.user.satKerId).split(';').filter(Boolean)

  try {
    const [rsBerdata, total] = await Promise.all([
      getRSBerdataRL314(kodeDipilih, periode),
      getTotalRSRL314(kodeDipilih, periode)
    ])

    const { urut, namaRS } = await urutkanMenurutNama(rsBerdata)
    const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit)
    const rows = kodeHalaman.length ? await getDetailRSRL314(kodeHalaman, periode) : []
    const data = urutkanBarisPerRS(rows, kodeHalaman).map((row) => ({
      id: row.id,
      rs_id: row.rs_id,
      nama_rs: namaRS(row.rs_id),
      rl_tiga_titik_empat_belas_id: row.rl_tiga_titik_empat_belas_id,
      jumlah: row.jumlah,
      rl_tiga_titik_empat_belas_jenis_kegiatan: {
        id: row.jenis_kegiatan_id,
        no: row.jenis_kegiatan_no,
        nama: row.jenis_kegiatan_nama
      }
    }))

    res.status(200).send({
      status: true,
      message: data.length ? "data found" : "data not found",
      data: data,
      rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
      total: total,
      pagination: pagination
    });
  } catch (err) {
    console.error(err)
    res.status(500).send({
      status: false,
      message: "Gagal mengambil data RL 3.14",
    });
  }
};

// Pemilik (rs_id) satu baris detail RL 3.14, untuk middleware cekAksesData
// pada endpoint /apisirs6v2/rltigatitikempatbelas/:id (GET/PATCH/DELETE)
export const cariRsIdRLTigaTitikEmpatBelas = async (id) => getRsIdDetailRL314(id)

export const getDataRLTigaTitikEmpatBelasById = (req, res) => {
  rlTigaTitikEmpatBelasDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: RLTigaTitikEmpatBelasJenisKegiatan,
        as : 'rl_tiga_titik_empat_belas_jenis_kegiatan',
        attributes: ["id","no","nama"],
      },
    })
    .then((results) => {
      res.status(200).send({
        status: true,
        message: "data found",
        data: results,
      });
    })
    .catch((err) => {
      console.error(err)
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const insertDataRLTigaTitikEmpatBelas = async (req, res) => {
  const schema = Joi.object({
    tahun: Joi.number().required(),
    tahunDanBulan: Joi.date().required(),
    data: Joi.array()
      .items(
        Joi.object().keys({
          rLTigaTitikEmpatBelasJenisKegiatanId: Joi.number().required(),
          jumlah: Joi.number().min(0)
        })
      )
      .required(),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  let transaction;

  try {
    transaction = await databaseSIRS.transaction();
    const rlInsertHeader = await rlTigaTitikEmpatBelas.create(
      {
        rs_id: req.user.satKerId,
        user_id: req.user.id,
        tahun: periodeDariQuery(req.body.tahunDanBulan),
      },
      { transaction }
    );
    const dataDetail = req.body.data.map((value, index) => {

      return {
        tahun: periodeDariQuery(req.body.tahunDanBulan),
        rs_id: req.user.satKerId,
        rl_tiga_titik_empat_belas_id: rlInsertHeader.id,
        rl_tiga_titik_empat_belas_jenis_kegiatan_id: value.rLTigaTitikEmpatBelasJenisKegiatanId,
        jumlah: value.jumlah,
        user_id: req.user.id
      };
    });

   await rlTigaTitikEmpatBelasDetail.bulkCreate(dataDetail, {
      transaction,
      updateOnDuplicate: ["jumlah"],
    });
    await transaction.commit();
    res.status(201).send({
      status: true,
      message: "data created",
      data: {
        id: rlInsertHeader.id,
      },
    });
  } catch (error) {
    if (transaction) {
      if (error.name == "SequelizeForeignKeyConstraintError") {
        res.status(400).send({
          status: false,
          message: "Gagal Input Data, Jenis Kegiatan Salah.",
        });s
      } else {
        console.error(error)
        res.status(400).send({
          status: false,
          message: "Gagal Input Data.",
        });
      }
      await transaction.rollback();
    }
  }
};

export const updateDataRLTigaTitikEmpatBelas = async (req, res) => {
  const schema = Joi.object({
    jumlah: Joi.number().required(),
  });
  const { error, value } = schema.validate(req.body);
  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }
  
  let transaction;
  try {
    transaction = await databaseSIRS.transaction();

    const existingData = await rlTigaTitikEmpatBelasDetail.findOne({
      where: {
        id: req.params.id,
        rs_id: req.user.satKerId,
      },
    });

    if (existingData) {
      if (
        existingData.jumlah !== req.body.jumlah 
      ) {
        existingData.jumlah = req.body.jumlah; 
        await existingData.save();
        await transaction.commit();

        res.status(201).send({
          status: true,
          message: "Data Diperbaharui",
        });
      } else {
        await transaction.rollback();
        res.status(200).send({
          status: false,
          message: "Nilai baru sama dengan nilai yang sebelumnya, tidak ada pembaruan",
        });
      }
    } else {
      await transaction.rollback();
      res.status(400).send({
        status: false,
        message: "Data tidak ditemukan",
      });
    }
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
    }
    res.status(500).send({
      status: false,
      message: "Gagal Memperbaharui Data",
    });
  }
};

export const deleteDataRLTigaTitikEmpatBelas = async (req, res) => {
  let transaction;
  try {
    transaction = await databaseSIRS.transaction();
    const count = await rlTigaTitikEmpatBelasDetail.destroy({
      where: {
        id: req.params.id,
        rs_id: req.user.satKerId,
      },
    });
    if (count != 0) {
      await transaction.commit();
      res.status(201).send({
        status: true,
        message: "Data Berhasil Dihapus",
        data: {
          deleted_rows: count,
        },
      });
    } else {
      await transaction.rollback();
      res.status(404).send({
        status: false,
        message: "Data Tidak Berhasil di Hapus",
      });
    }
  } catch (error) {
    await transaction.rollback();
    res.status(500).send({
      status: false,
      message: error,
    });
  }
};
