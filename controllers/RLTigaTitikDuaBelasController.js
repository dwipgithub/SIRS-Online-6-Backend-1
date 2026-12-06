import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from "../config/Database.js";
import {
  rlTigaTitikDuaBelasDetail,
  rlTigaTitikDuaBelasHeader,
  get,
  show,
  getRSBerdataRL312,
  getDetailRSRL312,
  getTotalRSRL312,
  getRsIdDetailRL312,
} from "../models/RLTigaTitikDuaBelasModel.js";
import {
  MAKS_RS_PER_HALAMAN,
  RS_PER_HALAMAN_DEFAULT,
  urutkanMenurutNama,
  potongHalaman,
  urutkanBarisPerRS,
} from "../services/HalamanRS.js";

import { SpesialisasiRLTigaTitikDuaBelas } from "../models/RLTigaTitikDuaBelasSpesialisasiModel.js";
import Joi from "joi";
import joiDate from "@joi/date";
import { periodeAwalBulan } from "../services/Periode.js"

export const insertDataRLTigaTitikDuaBelas = async (req, res) => {
  const schema = Joi.object({
    periodeBulan: Joi.number().greater(0).less(13).required(),
    periodeTahun: Joi.number().greater(2023).required(),
    data: Joi.array()
      .items(
        Joi.object()
          .keys({
            SpesialisasiId: Joi.number().required(),
            Khusus: Joi.number().required(),
            Besar: Joi.number().required(),
            Sedang: Joi.number().required(),
            Kecil: Joi.number().required(),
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

  const periodeBulan = String(req.body.periodeBulan);
  const periodeTahun = String(req.body.periodeTahun);
  const periode = periodeAwalBulan(req.body.periodeTahun, req.body.periodeBulan);

  let transaction;
  try {
    transaction = await databaseSIRS.transaction();
    const resultInsertHeader = await rlTigaTitikDuaBelasHeader.create(
      {
        rs_id: req.user.satKerId,
        periode: periode,
        user_id: req.user.id,
      },
      {
        transaction,
      }
    );

    const dataDetail = req.body.data.map((value, index) => {
      let totalall = value.Khusus + value.Besar + value.Sedang + value.Kecil;
      return {
        rs_id: req.user.satKerId,
        periode: periode,
        rl_tiga_titik_dua_belas_id: resultInsertHeader.id,
        rl_tiga_titik_dua_belas_spesialisasi_id: value.SpesialisasiId,
        khusus: value.Khusus,
        besar: value.Besar,
        sedang: value.Sedang,
        kecil: value.Kecil,
        total: totalall,
        user_id: req.user.id,
      };
    });

    const resultInsertDetail = await rlTigaTitikDuaBelasDetail.bulkCreate(
      dataDetail,
      {
        transaction,
        updateOnDuplicate: ["khusus", "besar", "sedang", "kecil", "total"],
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
          message: "Gagal Input Data, Spesialisasi Salah.",
        });
      } else if (error.name == "SequelizeUniqueConstraintError") {
        res.status(400).send({
          status: false,
          message: "Duplicate Data Periode.",
        });
      } else {
        res.status(400).send({
          status: false,
          message: "Gagal Input Data.",
          error: error.name,
        });
        console.error(error);
      }
      await transaction.rollback();
    }
  }
};

// GET /apisirs6v2/rltigatitikduabelas?rsId=A;B;C&periode=2026-1&page=1&limit=10
// (atau semuaWilayah=1&provinsiId=..|kabKotaId=..)
// Daftar RS divalidasi terhadap wilayah user oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS, bukan per baris, agar data
// satu RS tidak terpotong di dua halaman. Total dihitung untuk seluruh RS
// terpilih. Setiap baris berisi rs_id & nama_rs. RL 3.12 bulanan: periode = "tahun-bulan".
export const getRLTigaTitikDuaBelas = async (req, res) => {
  const joi = Joi.extend(joiDate);
  const schema = joi.object({
    rsId: joi.string(),
    semuaWilayah: joi.string().valid("0", "1"),
    provinsiId: joi.string(),
    kabKotaId: joi.string(),
    periode: joi.date().format("YYYY-M").required(),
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
      getRSBerdataRL312(kodeDipilih, periode),
      getTotalRSRL312(kodeDipilih, periode),
    ]);

    const { urut, namaRS } = await urutkanMenurutNama(rsBerdata);
    const { kodeHalaman, pagination } = potongHalaman(
      urut,
      kodeDipilih.length,
      page,
      limit
    );
    const rows = kodeHalaman.length
      ? await getDetailRSRL312(kodeHalaman, periode)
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
      message: "Gagal mengambil data RL 3.12",
    });
  }
};

// Untuk middleware cekAksesData pada endpoint ber-:id
// (GET/PATCH/DELETE /apisirs6v2/rltigatitikduabelas/:id; id = id baris detail).
// Mengembalikan rs_id pemilik data, atau null bila tidak ada.
export const cariRsIdRLTigaTitikDuaBelas = async (id) => getRsIdDetailRL312(id);

export const showRLTigaTitikDuaBelas = (req, res) => {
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

export const getDataRLTigaTitikDuaBelas = async (req, res) => {
  rlTigaTitikDuaBelasHeader
    .findAll({
      attributes: ["id", "tahun"],
      where: {
        rs_id: req.user.rsId,
        tahun: req.query.tahun,
      },
      include: {
        model: rlTigaTitikDuaBelasDetail,
        attributes: [
          "id",
          "rs_id",
          "tahun",
          "rl_tiga_titik_dua_belas_spesialisasi_id",
          "khusus",
          "besar",
          "sedang",
          "kecil",
          "total",
        ],
        include: {
          model: SpesialisasiRLTigaTitikDuaBelas,
        },
      },
      order: [
        [
          {
            model: rlTigaTitikDuaBelasDetail,
          },
          "rl_tiga_titik_dua_belas_spesialisasi_id",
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

export const getRLTigaTitikDuaBelasById = async (req, res) => {
  rlTigaTitikDuaBelasDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: SpesialisasiRLTigaTitikDuaBelas,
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

export const updateDataRLTigaTitikDuaBelas = async (req, res) => {
  const schema = Joi.object({
    khusus: Joi.number().required(),
    besar: Joi.number().required(),
    sedang: Joi.number().required(),
    kecil: Joi.number().required(),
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
    data["total"] = data.khusus + data.besar + data.sedang + data.kecil;
    try {
      transaction = await databaseSIRS.transaction();
      const update = await rlTigaTitikDuaBelasDetail.update(data, {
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

export const deleteDataRLTigaTitikDuaBelas = async (req, res) => {
  let transaction;
  try {
    transaction = await databaseSIRS.transaction();
    const count = await rlTigaTitikDuaBelasDetail.destroy({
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
// Tab SATUSEHAT RL 3.12 Pembedahan
// API: {{base_url}}/rl312?bulan_laporan=YYYY-MM&organization_id=..
//   data.spesialisasi[] -> satu baris per spesialisasi (baris TOTAL tidak disimpan)
// Tabel rl_tiga_titik_dua_belas_satusehat, kunci unik
//   (organization_id, bulan_laporan, spesialisasi_id) -> mode upsert.
// Nama spesialisasi & nama RS ikut disimpan apa adanya dari SATUSEHAT.
// ===================================================================
const satuSehatRL312 = buatSatuSehatRL({
  kode: "rl312",
  label: "RL 3.12",
  path: "/rl312",
  paramBulan: "bulan_laporan",
  paramOrg: "organization_id",
  daftar: (data) =>
    (data.spesialisasi || []).map((x) => ({
      ...x,
      spesialisasi_id: x.spesialisasi_id == null ? "" : String(x.spesialisasi_id).trim(),
      nama_spesialisasi: String(x.nama_spesialisasi || "").slice(0, 100),
      organization_name: String(data.organization_name || "").slice(0, 100),
    })),
  saring: (x) =>
    x.spesialisasi_id !== "" && x.nama_spesialisasi.toUpperCase() !== "TOTAL",
  tabel: "rl_tiga_titik_dua_belas_satusehat",
  kolomBulan: "bulan_laporan",
  kolomOrg: "organization_id",
  teks: [
    ["spesialisasi_id", "spesialisasi_id"],
    ["nama_spesialisasi", "nama_spesialisasi"],
    ["organization_name", "organization_name"],
  ],
  angka: [
    ["khusus", "khusus", (x) => x.khusus],
    ["besar", "besar", (x) => x.besar],
    ["sedang", "sedang", (x) => x.sedang],
    ["kecil", "kecil", (x) => x.kecil],
    ["total", "total", (x) => x.total],
  ],
  kunci: ["spesialisasi_id"],
  modeSimpan: "upsert",
});
export const getRLTigaTitikDuaBelasSatuSehat = satuSehatRL312.getTersimpan;
export const getPratinjauRLTigaTitikDuaBelasSatuSehat = satuSehatRL312.getPratinjau;
export const simpanRLTigaTitikDuaBelasSatuSehat = satuSehatRL312.simpan;
