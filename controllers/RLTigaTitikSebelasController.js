import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from "../config/Database.js";
import {
  rlTigaTitikSebelasHeader,
  rlTigaTitikSebelasDetail,
  get,
  show,
  getRSBerdataRL311,
  getDetailRSRL311,
  getTotalRSRL311,
  getRsIdDetailRL311,
} from "../models/RLTigaTitikSebelasModel.js";
import {
  MAKS_RS_PER_HALAMAN,
  RS_PER_HALAMAN_DEFAULT,
  urutkanMenurutNama,
  potongHalaman,
  urutkanBarisPerRS,
} from "../services/HalamanRS.js";


import { JenisKegiatanRLTigaTitikSebelas } from "../models/JenisKegiatanRLTigaTitikSebelasModel.js";

import Joi from "joi";
import joiDate from "@joi/date";

export const getDataRLTigaTitikSebelas = (req, res) => {
  rlTigaTitikSebelasHeader
    .findAll({
      attributes: ["id", "periode"],
      where: {
        rs_id: req.query.rsId,
        periode: req.query.tahun,
      },
      include: {
        model: rlTigaTitikSebelasDetail,
        attributes: [
          "id",
          "rs_id",
          "periode",
          "rl_tiga_titik_sebelas_jenis_kegiatan_id",
          "jumlah",
        ],
        include: {
          model: JenisKegiatanRLTigaTitikSebelas,
        },
      },
      order: [
        [
          { model: rlTigaTitikSebelasDetail },
          "rl_tiga_titik_sebelas_jenis_kegiatan_id",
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

// GET /apisirs6v2/rltigatitiksebelas?rsId=A;B;C&periode=2025&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=..)
// Daftar RS divalidasi terhadap wilayah user oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS, bukan per baris, agar data
// satu RS tidak terpotong di dua halaman. Total dihitung untuk seluruh RS
// terpilih. Setiap baris berisi rs_id & nama_rs. RL 3.11 tahunan: periode = tahun.
export const getRLTigaTitikSebelas = async (req, res) => {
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
      getRSBerdataRL311(kodeDipilih, periode),
      getTotalRSRL311(kodeDipilih, periode),
    ]);

    const { urut, namaRS } = await urutkanMenurutNama(rsBerdata);
    const { kodeHalaman, pagination } = potongHalaman(
      urut,
      kodeDipilih.length,
      page,
      limit
    );
    const rows = kodeHalaman.length
      ? await getDetailRSRL311(kodeHalaman, periode)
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
      message: "Gagal mengambil data RL 3.11",
    });
  }
};

// Untuk middleware cekAksesData pada endpoint ber-:id
// (GET/PATCH/DELETE /apisirs6v2/rltigatitiksebelas/:id; id = id baris detail).
// Mengembalikan rs_id pemilik data, atau null bila tidak ada.
export const cariRsIdRLTigaTitikSebelas = async (id) => getRsIdDetailRL311(id);

export const showRLTigaTitikSebelas = (req, res) => {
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

export const getDataRLTigaTitikSebelasDetail = (req, res) => {
  rlTigaTitikSebelasDetail
    .findAll({
      attributes: [
        "id",
        "rl_tiga_titik_sebelas_id",
        "jeniskegiatan_rl_tigatitiksebelas_id",
        "jumlah",
      ],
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

export const getRLTigaTitikSebelasById = async (req, res) => {
  rlTigaTitikSebelasDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: JenisKegiatanRLTigaTitikSebelas,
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

export const insertDataRLTigaTitikSebelas = async (req, res) => {
  const schema = Joi.object({
    tahun: Joi.number().required(),
    data: Joi.array()
      .items(
        Joi.object()
          .keys({
            jenisKegiatanId: Joi.number().required(),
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
    const resultInsertHeader = await rlTigaTitikSebelasHeader.create(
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
        rl_tiga_titik_sebelas_id: resultInsertHeader.id,
        rl_tiga_titik_sebelas_jenis_kegiatan_id: value.jenisKegiatanId,
        jumlah: value.jumlah,
        user_id: req.user.id,
      };
    });

    const resultInsertDetail = await rlTigaTitikSebelasDetail.bulkCreate(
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
          message: "Gagal Input Data, Jenis Kegiatan Salah.",
        });
      } else {
        res.status(400).send({
          status: false,
          message: "Gagal Input Data.",
          error: error,
        });
      }
      await transaction.rollback();
    }
  }
};

export const updateDataRLTigaTitikSebelas = async (req, res) => {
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
      const update = await rlTigaTitikSebelasDetail.update(data, {
        where: {
          id: req.params.id,
          rs_id: req.user.satKerId,
        },
      });
      //   console.log(update[0] ==);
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
          error: update,
        });
      }
    } catch (error) {
      if (transaction) {
        await transaction.rollback();
      }
      res.status(400).send({
        status: false,
        message: "Gagal Memperbaharui Data",
        error: error,
      });
    }
  } catch (error) {
    console.error(error.message);
    res.status(400).send({
      status: false,
      message: "Gagal Memperbaharui Data",
      error: error,
    });
  }

  //   console.log(req.body);
};

export const deleteDataRLTigaTitikSebelas = async (req, res) => {
  let transaction;
  try {
    transaction = await databaseSIRS.transaction();
    const count = await rlTigaTitikSebelasDetail.destroy({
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

// ===================================================================
// Tab SATUSEHAT RL 3.11 (laporan TAHUNAN; lihat services/SatuSehatRL.js)
// API: {{base_url}}/rl311?year=YYYY&organization_id=..  -> data.kegiatan[]
// Tabel rl_tiga_titik_sebelas_satusehat: kolom tahun (INT). Upsert per
// (organization_id, tahun, jenis_kegiatan_id) — kunci unik tabel harus
// mencakup jenis_kegiatan_id agar beberapa kegiatan per tahun bisa disimpan.
// ===================================================================
const satuSehatRL311 = buatSatuSehatRL({
  kode: "rl311",
  label: "RL 3.11",
  tahunan: true,
  path: "/rl311",
  paramBulan: "year",
  paramOrg: "organization_id",
  daftar: (data) =>
    (data.kegiatan || []).map((x) => ({ ...x, organization_name: data.organization_name || "" })),
  tabel: "rl_tiga_titik_sebelas_satusehat",
  kolomBulan: "tahun",
  kolomOrg: "organization_id",
  teks: [
    ["nama_jenis_kegiatan", "nama_jenis_kegiatan"],
    ["organization_name", "organization_name"],
  ],
  angka: [
    ["jenis_kegiatan_id", "jenis_kegiatan_id", (x) => x.jenis_kegiatan_id],
    ["jumlah", "jumlah", (x) => x.jumlah],
  ],
  kunci: ["jenis_kegiatan_id"],
});
export const getRLTigaTitikSebelasSatuSehat = satuSehatRL311.getTersimpan;
export const getPratinjauRLTigaTitikSebelasSatuSehat = satuSehatRL311.getPratinjau;
export const simpanRLTigaTitikSebelasSatuSehat = satuSehatRL311.simpan;
