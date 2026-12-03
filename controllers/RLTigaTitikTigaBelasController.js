import { databaseSIRS } from "../config/Database.js";
import {
  rlTigaTitikTigaBelasDetail,
  rlTigaTitikTigaBelasHeader,
  get,
  show,
  getRSBerdataRL313,
  getDetailRSRL313,
  getTotalRSRL313,
  getRsIdDetailRL313,
} from "../models/RLTigaTitikTigaBelasModel.js";
import {
  MAKS_RS_PER_HALAMAN,
  RS_PER_HALAMAN_DEFAULT,
  urutkanMenurutNama,
  potongHalaman,
  urutkanBarisPerRS,
} from "../services/HalamanRS.js";


import {
  JenisTindakanRLTigaTitikTigaBelasHeader,
  JenisTindakanRLTigaTitikTigaBelas,
} from "../models/RLTigaTitikTigaBelasJenisTindakanModel.js";

import Joi from "joi";
import joiDate from "@joi/date";

export const insertDataRLTigaTitikTigaBelas = async (req, res) => {
  const schema = Joi.object({
    tahun: Joi.number().required(),
    data: Joi.array()
      .items(
        Joi.object()
          .keys({
            rl_tiga_titik_tiga_belas_jenis_tindakan_id: Joi.number().required(),
            jumlah: Joi.number().required(),
          })
          .required()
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
    const resultInsertHeader = await rlTigaTitikTigaBelasHeader.create(
      {
        rs_id: req.user.satKerId,
        periode: req.body.tahun,
        user_id: req.user.id,
      },
      {
        transaction,
      }
    );

    const dataDetail = req.body.data.map((value, index) => {
      return {
        rs_id: req.user.satKerId,
        periode: req.body.tahun,
        rl_tiga_titik_tiga_belas_id: resultInsertHeader.id,
        rl_tiga_titik_tiga_belas_jenis_tindakan_id:
          value.rl_tiga_titik_tiga_belas_jenis_tindakan_id,
        jumlah: value.jumlah,
        user_id: req.user.id,
      };
    });
    const resultInsertDetail = await rlTigaTitikTigaBelasDetail.bulkCreate(
      dataDetail,
      {
        transaction,
        updateOnDuplicate: ["jumlah"],
      }
    );

    await transaction.commit();
    res.status(201).send({
      status: true,
      message: "Data Success Created",
      data: {
        id: resultInsertHeader,
      },
    });
  } catch (error) {
    if (transaction) {
      if (error.name == "SequelizeForeignKeyConstraintError") {
        res.status(400).send({
          status: false,
          message: "Gagal Input Data, Jenis Tindakan Salah.",
        });
      } else {
        res.status(400).send({
          status: false,
          message: "Gagal Input Data.",
          error: error.name,
        });
      }
      await transaction.rollback();
    }
  }
};

// GET /apisirs6v2/rltigatitiktigabelas?rsId=A;B;C&periode=2025&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=..)
// Daftar RS divalidasi terhadap wilayah user oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS, bukan per baris, agar data
// satu RS tidak terpotong di dua halaman. Total dihitung untuk seluruh RS
// terpilih. Setiap baris berisi rs_id & nama_rs. RL 3.13 tahunan: periode = tahun.
export const getRLTigaTitikTigaBelas = async (req, res) => {
  const joi = Joi.extend(joiDate);
  const schema = joi.object({
    rsId: joi.string(),
    semuaWilayah: joi.string().valid("0", "1"),
    provinsiId: joi.string(),
    kabKotaId: joi.string(),
    periode: joi.number().integer().min(2000).max(9999).required(),
    page: joi.number().integer().min(1),
    limit: joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN),
  });

  const { error, value } = schema.validate(req.query);

  if (error) {
    res.status(400).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  const page = value.page || 1;
  const limit = value.limit || RS_PER_HALAMAN_DEFAULT;
  const periode = req.query.periode;
  // Sementara (sebelum middleware cekWilayahRS dipasang di routes):
  // tanpa req.aksesRS hanya satu RS — rsId dari query atau RS milik user.
  const kodeDipilih = req.aksesRS
    ? req.aksesRS.kode
    : [String(req.query.rsId || req.user.satKerId)];

  try {
    const [rsBerdata, total] = await Promise.all([
      getRSBerdataRL313(kodeDipilih, periode),
      getTotalRSRL313(kodeDipilih, periode),
    ]);

    const { urut, namaRS } = await urutkanMenurutNama(rsBerdata);
    const { kodeHalaman, pagination } = potongHalaman(
      urut,
      kodeDipilih.length,
      page,
      limit
    );
    const rows = kodeHalaman.length
      ? await getDetailRSRL313(kodeHalaman, periode)
      : [];
    const data = urutkanBarisPerRS(rows, kodeHalaman).map((row) => ({
      ...row,
      rs_id: String(row.rs_id),
      nama_rs: namaRS(row.rs_id),
    }));

    res.status(200).send({
      status: true,
      message: data.length ? "data found" : "data not found",
      data: data,
      rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
      total: total,
      pagination: pagination,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      status: false,
      message: "Gagal mengambil data RL 3.13",
    });
  }
};

// Untuk middleware cekAksesData pada endpoint ber-:id
// (GET/PATCH/DELETE /apisirs6v2/rltigatitiktigabelas/:id; id = id baris detail).
// Mengembalikan rs_id pemilik data, atau null bila tidak ada.
export const cariRsIdRLTigaTitikTigaBelas = async (id) => getRsIdDetailRL313(id);

export const showRLTigaTitikTigaBelas = (req, res) => {
  show(req.params.id, (err, results) => {
    if (err) {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    }

    const message = results.length ? "data found" : "data not found";
    const data = results.length ? results[0] : null;

    res.status(200).send({
      status: true,
      message: message,
      data: data,
    });
  });
};

export const getDataRLTigaTitikTigaBelas = async (req, res) => {
  rlTigaTitikTigaBelasHeader
    .findAll({
      attributes: ["id", "tahun"],
      where: {
        rs_id: req.user.satKerId,
        periode: req.query.tahun,
      },
      include: {
        model: rlTigaTitikTigaBelasDetail,
        attributes: [
          "id",
          "rs_id",
          "tahun",
          "rl_tiga_titik_tiga_belas_jenis_tindakan_id",
          "jumlah",
        ],
        include: {
          model: JenisTindakanRLTigaTitikTigaBelas,
          include: {
            model: JenisTindakanRLTigaTitikTigaBelasHeader,
          },
        },
      },
      order: [
        [
          {
            model: rlTigaTitikTigaBelasDetail,
          },
          "rl_tiga_titik_tiga_belas_jenis_tindakan_id",
          "ASC",
        ],
      ],
    })
    .then((results) => {
      res.status(200).send({
        status: true,
        message: "Data Found",
        data: results,
      });
    })
    .catch((err) => {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const getRLTigaTitikTigaBelasById = async (req, res) => {
  rlTigaTitikTigaBelasDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: JenisTindakanRLTigaTitikTigaBelas,
        include: {
          model: JenisTindakanRLTigaTitikTigaBelasHeader,
        },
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
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const updateDataRLTigaTitikTigaBelas = async (req, res) => {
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
    const data = req.body;
    try {
      transaction = await databaseSIRS.transaction();
      const update = await rlTigaTitikTigaBelasDetail.update(data, {
        where: {
          id: req.params.id,
          rs_id: req.user.satKerId,
        },
      });
      if (update[0] != 0) {
        await transaction.commit();
        res.status(201).send({
          status: true,
          message: "Data Diperbaharui",
        });
      } else {
        await transaction.rollback();
        res.status(400).send({
          status: false,
          message: "Gagal Memperbaharui Data",
        });
      }
    } catch (error) {
      if (transaction) {
        await transaction.rollback();
      }
      res.status(400).send({
        status: false,
        message: "Gagal Memperbaharui Data",
      });
    }
  } catch (error) {
    console.error(error.message);
    res.status(400).send({
      status: false,
      message: "Gagal Memperbaharui Data",
    });
  }
};

export const deleteDataRLTigaTitikTigaBelas = async (req, res) => {
  let transaction;
  try {
    transaction = await databaseSIRS.transaction();
    const count = await rlTigaTitikTigaBelasDetail.destroy({
      where: {
        id: req.params.id,
        rs_id: req.user.satKerId,
      },
    });
    if (count != 0) {
      await transaction.commit();
      res.status(201).send({
        status: true,
        message: "data deleted successfully",
        data: {
          deleted_rows: count,
        },
      });
    } else {
      await transaction.rollback();
      res.status(404).send({
        status: false,
        message: "Gagal Menghapus Data",
      });
    }
  } catch (error) {
    console.error(error);
    await transaction.rollback();
    res.status(404).send({
      status: false,
      message: error,
    });
  }
};
