import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from "../config/Database.js";
import {
  rlTigaTitikEmpatHeader,
  rlTigaTitikEmpatDetail,
  jenisPengunjung,
} from "../models/RLTigaTitikEmpatModel.js";
import Joi from "joi";
import { RLTigaTitikEmpatSatusehat } from "../models/RLTigaTitikEmpatModel.js";
import axios from "axios";
import { satu_sehat_id, users_sso } from "../models/UserModel.js";
import joiDate from "@joi/date";
import { periodeDariQuery } from "../services/Periode.js"
import { QueryTypes } from "sequelize";
import {
  MAKS_RS_PER_HALAMAN,
  urutkanMenurutNama,
  potongHalaman,
  urutkanBarisPerRS,
} from "../services/HalamanRS.js";

// GET /apisirs6v2/rltigatitikempat?rsId=A;B;C&tahun=2026-1-01&page=1&limit=10
// atau ?semuaWilayah=1&provinsiId=..|kabKotaId=..&tahun=..
// Parameter `tahun` berisi tanggal awal bulan periode (nama lama dipertahankan).
// Daftar RS sudah divalidasi wilayahnya oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS. `data` berisi baris detail
// (satu baris per RS per jenis pengunjung) lengkap dengan rs_id & nama_rs.
export const getDataRLTigaTitikEmpat = async (req, res) => {
  const schema = Joi.object({
    rsId: Joi.string(),
    semuaWilayah: Joi.string().valid("0", "1"),
    provinsiId: Joi.string(),
    kabKotaId: Joi.string(),
    tahun: Joi.string()
      .pattern(/^\d{4}-\d{1,2}(-\d{1,2})?$/)
      .required(),
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN),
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
  const limit = value.limit || 10;
  const periode = periodeDariQuery(value.tahun); // "YYYY-MM-01"
  // Daftar RS dari middleware cekWilayahRS. Cadangan (bila middleware belum
  // dipasang di routes): satu RS dari query rsId, atau RS milik user.
  const kodeDipilih = req.aksesRS
    ? req.aksesRS.kode
    : [String(req.query.rsId || req.user.satKerId)];

  try {
    const [rsBerdata, totalRows] = await Promise.all([
      databaseSIRS.query(
        "SELECT DISTINCT rs_id FROM rl_tiga_titik_empat_detail " +
          "WHERE rs_id IN ( ? ) AND tahun = ? ORDER BY rs_id",
        { type: QueryTypes.SELECT, replacements: [kodeDipilih, periode] }
      ),
      // Total seluruh RS terpilih (tidak terpengaruh pagination)
      databaseSIRS.query(
        "SELECT COALESCE(SUM(jumlah), 0) AS jumlah FROM rl_tiga_titik_empat_detail " +
          "WHERE rs_id IN ( ? ) AND tahun = ?",
        { type: QueryTypes.SELECT, replacements: [kodeDipilih, periode] }
      ),
    ]);

    const { urut, namaRS } = await urutkanMenurutNama(
      rsBerdata.map((r) => String(r.rs_id))
    );
    const { kodeHalaman, pagination } = potongHalaman(
      urut,
      kodeDipilih.length,
      page,
      limit
    );

    const rows = kodeHalaman.length
      ? await rlTigaTitikEmpatDetail.findAll({
          where: { rs_id: kodeHalaman, tahun: periode }, // array -> IN (...)
          include: { model: jenisPengunjung },
          order: [
            ["rs_id", "ASC"],
            ["jenis_pengunjung_id", "ASC"],
          ],
        })
      : [];

    const data = urutkanBarisPerRS(
      rows.map((r) => r.toJSON()),
      kodeHalaman
    ).map((r) => ({ ...r, nama_rs: namaRS(r.rs_id) }));

    res.status(200).send({
      status: true,
      message: data.length ? "data found" : "data not found",
      data: data,
      rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
      total: { jumlah: Number(totalRows[0] ? totalRows[0].jumlah : 0) },
      pagination: pagination,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      status: false,
      message: "Gagal mengambil data RL 3.4",
    });
  }
};

// rs_id pemilik baris detail RL 3.4. Dipakai cekAksesData untuk
// /rltigatitikempatdetail/:id (GET, PATCH) dan /rltigatitikempat/:id (DELETE)
export const cariRsIdRL34 = async (id) => {
  const row = await rlTigaTitikEmpatDetail.findByPk(id, {
    attributes: ["rs_id"],
  });
  return row ? row.rs_id : null;
};

export const getDataRLTigaTitikEmpatSatuSehat = async (req, res) => {
  try {
    const periode = req.query.periode;
    if (!periode) {
      return res.status(400).json({
        status: false,
        message: "Parameter 'periode' (format: YYYY-MM) wajib diisi.",
      });
    }

    // Ambil organization_id dari satu_sehat_id berdasarkan req.user.satKerId
    const koders = req.user.satKerId;
    const satuSehat = await satu_sehat_id.findOne({
      where: { kode_baru_faskes: koders },
      attributes: ["organization_id"],
    });

    if (!satuSehat) {
      return res.status(404).json({
        status: false,
        message: "OrganizationId Tidak Ada",
      });
    }
    const organization_id = satuSehat.organization_id;

    const baseUrl =
      (req.query.baseUrl && req.query.baseUrl.trim()) ||
      process.env.SATUSEHAT_BASE_URL ||
      "https://fhir-sirs-dev.dto.kemkes.go.id";

    const apiKey =
      (req.query.apiKey && req.query.apiKey.trim()) ||
      process.env.SATUSEHAT_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        status: false,
        message:
          "API key tidak tersedia. Silakan set process.env.SATUSEHAT_API_KEY atau kirim lewat query apiKey untuk testing.",
      });
    }

    // Pastikan baseUrl tidak mengandung /v1/rlreport
    let cleanBaseUrl = baseUrl
      .replace(/\/?v1\/rlreport\/?$/, "")
      .replace(/\/$/, "");
    const url = `${cleanBaseUrl}/v1/rlreport/rl34?month=${encodeURIComponent(
      periode
    )}&organization_id=${encodeURIComponent(organization_id)}`;

    const options = {
      method: "GET",
      url: url,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
    };

    try {
      const response = await axios.get(url, {
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
      });


      const data = response.data;

      // Insert or update data RL 3.4 Satusehat
      if (data && data.data && data.data.month) {
        const payload = {
          month: data.data.month,
          organization_id: data.data.organization_id,
          new_visitors: data.data.new_visitors,
          returning_visitors: data.data.returning_visitors,
          total_visitors: data.data.total_visitors,
        };
        RLTigaTitikEmpatSatusehat.findOne({
          where: {
            month: payload.month,
            organization_id: payload.organization_id,
          },
        }).then((existing) => {
          if (existing) {
            // update
            existing
              .update({
                new_visitors: payload.new_visitors,
                returning_visitors: payload.returning_visitors,
                total_visitors: payload.total_visitors,
              })
              .catch((err) => {
                console.error(
                  "Gagal update rl_tiga_titik_empat_satusehat:",
                  err
                );
              });
          } else {
            // insert
            RLTigaTitikEmpatSatusehat.create(payload)
              .catch((err) => {
                console.error(
                  "Gagal insert rl_tiga_titik_empat_satusehat:",
                  err
                );
              });
          }
        });
      }

      return res.status(200).json({
        status: true,
        message: "data found",
        data: data,
      });
    } catch (error) {
      console.error("Request error:", error.message);
      if (error.response) {
        const statusCode = error.response.status;
        const data = error.response.data;
        if (statusCode === 404) {
          return res.status(404).json({
            status: false,
            message: data.message || "Not Found",
            detail: "Data tidak ditemukan dari API Satusehat",
          });
        }
        if (statusCode >= 400) {
          return res.status(statusCode).json({
            status: false,
            message: data.message || "Error dari Satusehat",
            detail: data.detail || null,
          });
        }
      }
      return res.status(500).json({
        status: false,
        message: "Gagal mengambil data dari Satusehat",
        detail: error.message,
      });
    }
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: "Gagal mengambil organization_id",
      detail: err.message,
    });
  }
};

// Endpoint untuk menampilkan data RL 3.4 Satusehat yang sudah tersimpan (Satusehat Local)
export const getDataRLTigaTitikEmpatSatusehatLocal = async (req, res) => {
  try {
    const where = {};
    if (req.query.month) where.month = req.query.month;
    if (req.query.organization_id)
      where.organization_id = req.query.organization_id;
    const data = await RLTigaTitikEmpatSatusehat.findAll({ where });
    res.status(200).json({
      status: true,
      message: "data found",
      data,
    });
  } catch (err) {
    res.status(500).json({
      status: false,
      message: "Gagal mengambil data RL 3.4 Satusehat lokal",
      detail: err.message,
    });
  }
};

export const insertDataRLTigaTitikEmpat = async (req, res) => {
  const schema = Joi.object({
    tahun: Joi.number().required(),
    tahunDanBulan: Joi.date().required(),
    data: Joi.array()
      .items(
        Joi.object()
          .keys({
            jenisPengunjungId: Joi.number().required(),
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
    const resultInsertHeader = await rlTigaTitikEmpatHeader.create(
      {
        rs_id: req.user.satKerId,
        tahun: periodeDariQuery(req.body.tahunDanBulan),
        user_id: req.user.id,
      },
      { transaction }
    );

    const dataDetail = req.body.data.map((value, index) => {
      return {
        rs_id: req.user.satKerId,
        tahun: periodeDariQuery(req.body.tahunDanBulan),
        rl_tiga_titik_empat_id: resultInsertHeader.id,
        jenis_pengunjung_id: value.jenisPengunjungId,
        jumlah: value.jumlah,
        user_id: req.user.id,
      };
    });

    const resultInsertDetail = await rlTigaTitikEmpatDetail.bulkCreate(
      dataDetail,
      {
        transaction,
        updateOnDuplicate: ["jumlah"],
      }
    );
    // console.log(resultInsertDetail[0].id)
    await transaction.commit();
    res.status(201).send({
      status: true,
      message: "data created",
      data: {
        id: resultInsertHeader.id,
      },
    });
  } catch (error) {
    console.error(error);
    if (transaction) {
      await transaction.rollback();
    }
    res.status(400).send({
      status: false,
      message: "data not created",
      error: error,
    });
  }
};

export const updateDataRLTigaTitikEmpat = async (req, res) => {
  try {
    await rlTigaTitikEmpatDetail.update(req.body, {
      where: {
        id: req.params.id,
      },
    });
    res.status(200).json({ message: "RL Updated" });
  } catch (error) {
    console.error(error.message);
  }
};

export const deleteDataRLTigaTitikEmpat = async (req, res) => {
  try {
    const count = await rlTigaTitikEmpatDetail.destroy({
      where: {
        id: req.params.id,
      },
    });
    res.status(201).send({
      status: true,
      message: "data deleted successfully",
      data: {
        deleted_rows: count,
      },
    });
  } catch (error) {
    res.status(404).send({
      status: false,
      message: error,
    });
  }
};

export const getRLTigaTitikEmpatById = async (req, res) => {
  rlTigaTitikEmpatDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: jenisPengunjung,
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

// ===================================================================
// Tab SATUSEHAT RL 3.4 (pola baru, lihat services/SatuSehatRL.js) — menggantikan
// getDataRLTigaTitikEmpatSatuSehat lama (yang menerima baseUrl/apiKey dari query).
// API: {{base_url}}/rl34?month=YYYY-MM&organization_id=..
// Respons berupa satu objek (new_visitors, returning_visitors, total_visitors).
// Tabel rl_tiga_titik_empat_satusehat tidak punya kunci unik -> mode "ganti".
// ===================================================================
const satuSehatRL34 = buatSatuSehatRL({
  kode: "rl34",
  label: "RL 3.4",
  path: "/rl34",
  paramBulan: "month",
  paramOrg: "organization_id",
  daftar: (data) => [data],
  tabel: "rl_tiga_titik_empat_satusehat",
  kolomBulan: "month",
  kolomOrg: "organization_id",
  teks: [],
  angka: ["new_visitors", "returning_visitors", "total_visitors"].map((n) => [n, n, (x) => x[n]]),
  kunci: [],
  modeSimpan: "ganti",
});
export const getRLTigaTitikEmpatSatuSehatBaru = satuSehatRL34.getTersimpan;
export const getPratinjauRLTigaTitikEmpatSatuSehat = satuSehatRL34.getPratinjau;
export const simpanRLTigaTitikEmpatSatuSehat = satuSehatRL34.simpan;
