import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from "../config/Database.js";

import Joi from "joi";
import { QueryTypes } from "sequelize";
import {
  MAKS_RS_PER_HALAMAN,
  urutkanMenurutNama,
  potongHalaman,
  urutkanBarisPerRS,
} from "../services/HalamanRS.js";
import {
  rlTigaTitikTiga,
  rlTigaTitikTigaDetail,
} from "../models/RLTigaTitikTiga.js";
import { jenisPelayananTigaTitikTiga } from "../models/JenisPelayananTigaTitikTiga.js";

//new

// Kolom angka RL 3.3 (urutan sama dengan tabel di frontend)
const KOLOM_ANGKA_RL33 = [
  "total_pasien_rujukan",
  "total_pasien_non_rujukan",
  "tlp_dirawat",
  "tlp_dirujuk",
  "tlp_pulang",
  "m_igd_laki",
  "m_igd_perempuan",
  "doa_laki",
  "doa_perempuan",
  "luka_laki",
  "luka_perempuan",
  "false_emergency",
];

// Filter periode pada tabel header (tahun & bulan opsional, seperti sebelumnya)
const filterPeriodeRL33 = (tahun, bulan) => {
  let sql = "";
  const nilai = [];
  if (tahun) {
    sql += "AND h.tahun = ? ";
    nilai.push(Number(tahun));
  }
  if (bulan) {
    sql += "AND h.bulan = ? ";
    nilai.push(Number(bulan));
  }
  return { sql, nilai };
};

// Kode RS (dari daftarKode) yang punya data RL 3.3 pada periode tsb
const getRSBerdataRL33 = async (daftarKode, tahun, bulan) => {
  const p = filterPeriodeRL33(tahun, bulan);
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT h.rs_id FROM rl_tiga_titik_tiga h " +
      "INNER JOIN rl_tiga_titik_tiga_detail d ON d.rl_tiga_titik_tiga_id = h.id " +
      "WHERE h.rs_id IN ( ? ) " +
      p.sql +
      "ORDER BY h.rs_id",
    { type: QueryTypes.SELECT, replacements: [daftarKode, ...p.nilai] }
  );
  return rows.map((r) => String(r.rs_id));
};

// Total seluruh RS terpilih (tidak terpengaruh pagination). Baris induk
// (no "1" Bedah dan "2" Non Bedah) tidak ikut dijumlah karena nilainya sudah
// merupakan jumlah dari sub-barisnya (sama dengan perhitungan di frontend).
const getTotalRL33 = async (daftarKode, tahun, bulan) => {
  const p = filterPeriodeRL33(tahun, bulan);
  const rows = await databaseSIRS.query(
    "SELECT " +
      KOLOM_ANGKA_RL33.map((k) => `COALESCE(SUM(d.${k}), 0) AS ${k}`).join(", ") +
      " FROM rl_tiga_titik_tiga h " +
      "INNER JOIN rl_tiga_titik_tiga_detail d ON d.rl_tiga_titik_tiga_id = h.id " +
      "INNER JOIN rl_tiga_titik_tiga_jenis_pelayanan jp ON jp.id = d.jenis_pelayanan_rl_tiga_titik_tiga_id " +
      "WHERE h.rs_id IN ( ? ) AND jp.no NOT IN ('1', '2') " +
      p.sql,
    { type: QueryTypes.SELECT, replacements: [daftarKode, ...p.nilai] }
  );
  const total = {};
  KOLOM_ANGKA_RL33.forEach((k) => {
    total[k] = Number(rows[0] ? rows[0][k] : 0);
  });
  return total;
};

// GET /apisirs6v2/rltigatitiktiga?rsId=A;B;C&tahun=2026&bulan=1&page=1&limit=10
// atau ?semuaWilayah=1&provinsiId=..|kabKotaId=..&tahun=..&bulan=..
// Daftar RS sudah divalidasi wilayahnya oleh middleware cekWilayahRS
// (req.aksesRS.kode). Pagination dihitung per RS.
// Bentuk `data` TETAP seperti sebelumnya (header per RS per periode berisi
// rl_tiga_titik_tiga_details) karena dipakai juga oleh FormUbahRL33 &
// getParent di RL33Manual; setiap header dan detail kini membawa rs_id &
// nama_rs.
export const getDataRLTigaTitikTiga = async (req, res) => {
  const schema = Joi.object({
    rsId: Joi.string(),
    semuaWilayah: Joi.string().valid("0", "1"),
    provinsiId: Joi.string(),
    kabKotaId: Joi.string(),
    tahun: Joi.number().integer().min(1900),
    bulan: Joi.number().integer().min(1).max(12),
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
  const { tahun, bulan } = value;
  // Daftar RS dari middleware cekWilayahRS. Cadangan (bila middleware belum
  // dipasang di routes): satu RS dari query rsId, atau RS milik user.
  const kodeDipilih = req.aksesRS
    ? req.aksesRS.kode
    : [String(req.query.rsId || req.user.satKerId)];

  try {
    const [rsBerdata, total] = await Promise.all([
      getRSBerdataRL33(kodeDipilih, tahun, bulan),
      getTotalRL33(kodeDipilih, tahun, bulan),
    ]);
    const { urut, namaRS } = await urutkanMenurutNama(rsBerdata);
    const { kodeHalaman, pagination } = potongHalaman(
      urut,
      kodeDipilih.length,
      page,
      limit
    );

    let headers = [];
    if (kodeHalaman.length) {
      const where = { rs_id: kodeHalaman }; // array -> IN (...)
      if (tahun) where.tahun = tahun;
      if (bulan) where.bulan = bulan;
      headers = await rlTigaTitikTiga.findAll({
        attributes: ["id", "rs_id", "tahun", "bulan"],
        where: where,
        include: {
          model: rlTigaTitikTigaDetail,
          required: true,
          include: {
            model: jenisPelayananTigaTitikTiga,
            attributes: ["id", "no", "nama"],
            as: "jenis_pelayanan_rl_tiga_titik_tiga",
          },
        },
        order: [
          ["id", "ASC"],
          [
            rlTigaTitikTigaDetail,
            {
              model: jenisPelayananTigaTitikTiga,
              as: "jenis_pelayanan_rl_tiga_titik_tiga",
            },
            "no",
            "ASC",
          ],
        ],
      });
    }

    const data = urutkanBarisPerRS(
      headers.map((h) => h.toJSON()),
      kodeHalaman
    ).map((h) => ({
      ...h,
      nama_rs: namaRS(h.rs_id),
      rl_tiga_titik_tiga_details: (h.rl_tiga_titik_tiga_details || []).map(
        (d) => ({ ...d, rs_id: h.rs_id, nama_rs: namaRS(h.rs_id) })
      ),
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
      message: "Gagal mengambil data RL 3.3",
    });
  }
};

// rs_id pemilik baris detail RL 3.3. Dipakai cekAksesData untuk
// /rltigatitiktigadetail/:id (GET, PATCH) dan /rltigatitiktiga/:id (DELETE)
export const cariRsIdRL33 = async (id) => {
  const row = await rlTigaTitikTigaDetail.findByPk(id, {
    attributes: ["rs_id"],
  });
  return row ? row.rs_id : null;
};

// Unknown
export const getDataRLTigaTitikTigaDetailPelayanan = (req, res) => {
  rlTigaTitikTigaDetail
    .findAll({
      attributes: [
        "id",
        "rl_tiga_titik_tiga_id",
        "total_pasien_rujukan",
        "total_pasien_non_rujukan",
        "tlp_dirawat",
        "tlp_dirujuk",
        "tlp_pulang",
        "m_igd_laki",
        "m_igd_perempuan",
        "doa_laki",
        "doa_perempuan",
        "luka_laki",
        "luka_perempuan",
        "false_emergency",
      ],
      where: {
        rs_id: req.user.satKerId,
        tahun: req.query.tahun,
      },
      include: {
        model: jenisPelayananTigaTitikTiga,
        attributes: ["id", "no", "nama"],
        as: "jenis_pelayanan_rl_tiga_titik_tiga",
      },
      order: [
        [
          {
            model: jenisPelayananTigaTitikTiga,
            as: "jenis_pelayanan_rl_tiga_titik_tiga",
          },
          "id",
          "ASC",
        ],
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
      console.error(err);
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

// Done
export const getDataRLTigaTitikTigaById = (req, res) => {
  rlTigaTitikTigaDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: jenisPelayananTigaTitikTiga,
        attributes: ["id", "no", "nama"],
        as: "jenis_pelayanan_rl_tiga_titik_tiga",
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

export const getDataRLTigaTitikTigaDetails = (req, res) => {
  rlTigaTitikTigaDetail
    .findOne({
      where: {
        rs_id: req.user.satKerId,
        user_id: req.user.id,
        tahun: `${req.query.tahun}-${req.query.bulan}-01`,
        // bulan: req.query.bulan,
        jenis_pelayanan_rl_tiga_titik_tiga_id: req.query.specificId,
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

// Done
// export const insertDataRLTigaTitikTiga = async (req, res) => {
//   const schema = Joi.object({
//     tahun: Joi.number().required(),
//     bulan: Joi.number().required(),
//     data: Joi.array()
//       .items(
//         Joi.object().keys({
//           jenisPelayananTigaTitikTigaId: Joi.number().required(),
//           total_pasien_rujukan: Joi.number().min(0),
//           total_pasien_non_rujukan: Joi.number().min(0),
//           tlp_dirawat: Joi.number().min(0),
//           tlp_dirujuk: Joi.number().min(0),
//           tlp_pulang: Joi.number().min(0),
//           m_igd_laki: Joi.number().min(0),
//           m_igd_perempuan: Joi.number().min(0),
//           doa_laki: Joi.number().min(0),
//           doa_perempuan: Joi.number().min(0),
//           luka_laki: Joi.number().min(0),
//           luka_perempuan: Joi.number().min(0),
//           false_emergency: Joi.number().min(0),
//         })
//       )
//       .required(),
//   });

//   const { error, value } = schema.validate(req.body);
//   if (error) {
//     res.status(404).send({
//       status: false,
//       message: error.details[0].message,
//     });
//     return;
//   }

//   let transaction;

//   try {
//     transaction = await databaseSIRS.transaction();
//     let rlTigaTitikTIgaID;

//     const dataExisted = await rlTigaTitikTiga.findOne({
//       where: {
//         tahun: req.body.tahun,
//         bulan: req.body.bulan,
//         rs_id: req.user.satKerId,
//         user_id: req.user.id,
//       },
//     });

//     if (dataExisted) {
//       rlTigaTitikTIgaID = dataExisted.id;
//     } else {
//       const rlInsertHeader = await rlTigaTitikTiga.create(
//         {
//           rs_id: req.user.satKerId,
//           user_id: req.user.id,
//           tahun: req.body.tahun,
//           bulan: req.body.bulan,
//         },
//         { transaction }
//       );

//       rlTigaTitikTIgaID = rlInsertHeader.id;
//     }

//     const dataDetail = req.body.data.map((value, index) => {
//       const now = new Date();
//       const date = now.getDate();
//       const bulan = req.body.bulan < 10 ? `0${req.body.bulan}` : req.body.bulan;
//       return {
//         tahun: `${req.body.tahun}-${bulan}-01`,
//         bulan: req.body.bulan,
//         rs_id: req.user.satKerId,
//         rl_tiga_titik_tiga_id: rlTigaTitikTIgaID,
//         jenis_pelayanan_rl_tiga_titik_tiga_id:
//           value.jenisPelayananTigaTitikTigaId,
//         total_pasien_rujukan: value.total_pasien_rujukan,
//         total_pasien_non_rujukan: value.total_pasien_non_rujukan,
//         tlp_dirawat: value.tlp_dirawat,
//         tlp_dirujuk: value.tlp_dirujuk,
//         tlp_pulang: value.tlp_pulang,
//         m_igd_laki: value.m_igd_laki,
//         m_igd_perempuan: value.m_igd_perempuan,
//         doa_laki: value.doa_laki,
//         doa_perempuan: value.doa_perempuan,
//         luka_laki: value.luka_laki,
//         luka_perempuan: value.luka_perempuan,
//         false_emergency: value.false_emergency,
//         user_id: req.user.id,
//       };
//     });

//     await rlTigaTitikTigaDetail.bulkCreate(dataDetail, {
//       transaction,
//       updateOnDuplicate: ["total_pasien_rujukan"],
//       updateOnDuplicate: ["total_pasien_non_rujukan"],
//       updateOnDuplicate: ["tlp_dirawat"],
//       updateOnDuplicate: ["tlp_dirujuk"],
//       updateOnDuplicate: ["tlp_pulang"],
//       updateOnDuplicate: ["m_igd_laki"],
//       updateOnDuplicate: ["m_igd_perempuan"],
//       updateOnDuplicate: ["doa_laki"],
//       updateOnDuplicate: ["doa_perempuan"],
//       updateOnDuplicate: ["luka_laki"],
//       updateOnDuplicate: ["luka_perempuan"],
//       updateOnDuplicate: ["false_emergency"],
//     });

//     await transaction.commit();
//     res.status(201).send({
//       status: true,
//       message: "data created",
//       data: {
//         id: rlTigaTitikTIgaID,
//       },
//     });
//   } catch (error) {
//     await transaction.rollback();
//     if (error.name == "SequelizeForeignKeyConstraintError") {
//       res.status(400).send({
//         status: false,
//         message: "Gagal Input Data, Jenis Kegiatan Salah.",
//         data: error,
//       });
//     } else {
//       console.log(error);
//       res.status(400).send({
//         status: false,
//         message: error,
//       });
//     }
//     // if (transaction) {
//     //   if (error.name == "SequelizeForeignKeyConstraintError") {
//     //     res.status(400).send({
//     //       status: false,
//     //       message: "Gagal Input Data, Jenis Kegiatan Salah.",
//     //       data: error,
//     //     });
//     //   } else {
//     //     console.log(error);
//     //     res.status(400).send({
//     //       status: false,
//     //       message: error,
//     //     });
//     //   }
//     //   await transaction.rollback();
//     // }
//   }
// };

export const insertDataRLTigaTitikTiga = async (req, res) => {
  const schema = Joi.object({
    tahun: Joi.number().required(),
    bulan: Joi.number().required(),
    data: Joi.array()
      .items(
        Joi.object().keys({
          jenisPelayananTigaTitikTigaId: Joi.number().required(),
          total_pasien_rujukan: Joi.number().min(0).optional(),
          total_pasien_non_rujukan: Joi.number().min(0).optional(),
          tlp_dirawat: Joi.number().min(0).optional(),
          tlp_dirujuk: Joi.number().min(0).optional(),
          tlp_pulang: Joi.number().min(0).optional(),
          m_igd_laki: Joi.number().min(0).optional(),
          m_igd_perempuan: Joi.number().min(0).optional(),
          doa_laki: Joi.number().min(0).optional(),
          doa_perempuan: Joi.number().min(0).optional(),
          luka_laki: Joi.number().min(0).optional(),
          luka_perempuan: Joi.number().min(0).optional(),
          false_emergency: Joi.number().min(0).optional(),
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

  const transaction = await databaseSIRS.transaction()
  try {
    const resultInsertHeader = await rlTigaTitikTiga.create(
      {
        rs_id: req.user.rsId,
        tahun: req.body.tahun,
        user_id: req.user.id,
        rs_id: req.user.satKerId,
        bulan: req.body.bulan,
      },
      { transaction }
    );

    const dataDetail = req.body.data.map((value, index) => {
      const now = new Date();
      const bulan = req.body.bulan < 10 ? `0${req.body.bulan}` : req.body.bulan;
      return {
        tahun: `${req.body.tahun}-${bulan}-01`,
        bulan: req.body.bulan,
        rs_id: req.user.satKerId,
        rl_tiga_titik_tiga_id: resultInsertHeader.id,
        jenis_pelayanan_rl_tiga_titik_tiga_id:
          value.jenisPelayananTigaTitikTigaId,
        total_pasien_rujukan: value.total_pasien_rujukan,
        total_pasien_non_rujukan: value.total_pasien_non_rujukan,
        tlp_dirawat: value.tlp_dirawat,
        tlp_dirujuk: value.tlp_dirujuk,
        tlp_pulang: value.tlp_pulang,
        m_igd_laki: value.m_igd_laki,
        m_igd_perempuan: value.m_igd_perempuan,
        doa_laki: value.doa_laki,
        doa_perempuan: value.doa_perempuan,
        luka_laki: value.luka_laki,
        luka_perempuan: value.luka_perempuan,
        false_emergency: value.false_emergency,
        user_id: req.user.id,
      };
    });

    await rlTigaTitikTigaDetail.bulkCreate(
      dataDetail,
      {
        transaction: transaction,
        updateOnDuplicate: [
          "total_pasien_rujukan",
          "total_pasien_non_rujukan",
          "tlp_dirawat",
          "tlp_dirujuk",
          "tlp_pulang",
          "m_igd_laki",
          "m_igd_perempuan",
          "doa_laki",
          "doa_perempuan",
          "luka_laki",
          "luka_perempuan",
          "false_emergency",
        ],
      }
    );

    await transaction.commit();
    res.status(201).send({
      status: true,
      message: "data created",
      data: {
        id: resultInsertHeader.id,
      },
    });
  } catch (error) {
    console.error(error)
    await transaction.rollback()
    if (error.name === 'SequelizeUniqueConstraintError') {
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

// Done
// export const updateDataRLTigaTitikTiga = async (req, res) => {
//   const schema = Joi.object({
//     total_pasien_rujukan: Joi.number().required(),
//     total_pasien_non_rujukan: Joi.number().required(),
//     tlp_dirawat: Joi.number().required(),
//     tlp_dirujuk: Joi.number().required(),
//     tlp_pulang: Joi.number().required(),
//     m_igd_laki: Joi.number().required(),
//     m_igd_perempuan: Joi.number().required(),
//     doa_laki: Joi.number().required(),
//     doa_perempuan: Joi.number().required(),
//     luka_laki: Joi.number().required(),
//     luka_perempuan: Joi.number().required(),
//     false_emergency: Joi.number().required(),
//   });

//   const { error, value } = schema.validate(req.body);

//   if (error) {
//     res.status(404).send({
//       status: false,
//       message: error.details[0].message,
//     });
//     return;
//   }

//   let transaction;
//   try {
//     transaction = await databaseSIRS.transaction();

//     const existingData = await rlTigaTitikTigaDetail.findOne({
//       where: {
//         id: req.params.id,
//         rs_id: req.user.satKerId,
//       },
//     });

//     if (existingData) {
//       if (existingData.total_pasien_rujukan !== req.body.total_pasien_rujukan)
//         existingData.total_pasien_rujukan = req.body.total_pasien_rujukan;
//       if (
//         existingData.total_pasien_non_rujukan !==
//         req.body.total_pasien_non_rujukan
//       )
//         existingData.total_pasien_non_rujukan =
//           req.body.total_pasien_non_rujukan;
//       if (existingData.tlp_dirawat !== req.body.tlp_dirawat)
//         existingData.tlp_dirawat = req.body.tlp_dirawat;
//       if (existingData.tlp_dirujuk !== req.body.tlp_dirujuk)
//         existingData.tlp_dirujuk = req.body.tlp_dirujuk;
//       if (existingData.tlp_pulang !== req.body.tlp_pulang)
//         existingData.tlp_pulang = req.body.tlp_pulang;
//       if (existingData.m_igd_laki !== req.body.m_igd_laki)
//         existingData.m_igd_laki = req.body.m_igd_laki;
//       if (existingData.m_igd_perempuan !== req.body.m_igd_perempuan)
//         existingData.m_igd_perempuan = req.body.m_igd_perempuan;
//       if (existingData.doa_laki !== req.body.doa_laki)
//         existingData.doa_laki = req.body.doa_laki;
//       if (existingData.doa_perempuan !== req.body.doa_perempuan)
//         existingData.doa_perempuan = req.body.doa_perempuan;
//       if (existingData.luka_laki !== req.body.luka_laki)
//         existingData.luka_laki = req.body.luka_laki;
//       if (existingData.luka_perempuan !== req.body.luka_perempuan)
//         existingData.luka_perempuan = req.body.luka_perempuan;
//       if (existingData.false_emergency !== req.body.false_emergency)
//         existingData.false_emergency = req.body.false_emergency;

//       await existingData.save();
//       await transaction.commit();

//       res.status(201).send({
//         status: true,
//         message: "Data berhasil diperbaharui.",
//       });
//     } else {
//       await transaction.rollback();
//       res.status(400).send({
//         status: false,
//         message: "Data tidak ditemukan",
//       });
//     }
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback();
//     }
//     res.status(500).send({
//       status: false,
//       message: "Gagal Memperbaharui Data",
//     });
//   }
// };

export const updateDataRLTigaTitikTiga = async (req, res) => {
  const schema = Joi.object({
    total_pasien_rujukan: Joi.number().required(),
    total_pasien_non_rujukan: Joi.number().required(),
    tlp_dirawat: Joi.number().required(),
    tlp_dirujuk: Joi.number().required(),
    tlp_pulang: Joi.number().required(),
    m_igd_laki: Joi.number().required(),
    m_igd_perempuan: Joi.number().required(),
    doa_laki: Joi.number().required(),
    doa_perempuan: Joi.number().required(),
    luka_laki: Joi.number().required(),
    luka_perempuan: Joi.number().required(),
    false_emergency: Joi.number().required(),
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  try {
    const update = await rlTigaTitikTigaDetail.update(
      {
        total_pasien_rujukan: req.body.totalPasienRujukan,
        total_pasien_non_rujukan: req.body.totalPasienNonRujukan,
        tlp_dirawat: req.body.tlpDirawat,
        tlp_dirujuk: req.body.tlpDirujuk,
        tlp_pulang: req.body.tlpPulang,
        m_igd_laki: req.body.mIgdLaki,
        m_igd_perempuan: req.body.mIgdPerempuan,
        doa_laki: req.body.doaLaki,
        doa_perempuan: req.body.doaPerempuan,
        luka_laki: req.body.lukaLaki,
        luka_perempuan: req.body.lukaPerempuan,
        false_emergency: req.body.falseEmergency,
        user_id: req.user.id,
      },
      {
        where: {
          id: req.params.id,
          rs_id: req.user.satKerId,
        },
      }
    );

    res.status(201).send({
      status: true,
      message: update,
    });
  } catch (error) {
    res.status(500).send({
      status: false,
      message: "Gagal Memperbaharui Data",
    });
  }
};


// Done
export const deleteDataRLTigaTitikTiga = async (req, res) => {
  try {
    const count = await rlTigaTitikTigaDetail.destroy({
      where: {
        id: req.params.id,
        rs_id: req.user.satKerId,
      },
    });

    if (count == 0) {
      res.status(404).send({
        status: true,
        message: "Data Not Found",
        data: {
          deleted_rows: count,
        },
      });
    } else {
      res.status(201).send({
        status: true,
        message: "data deleted successfully",
        data: {
          deleted_rows: count,
        },
      });
    }
  } catch (error) {
    res.status(500).send({
      status: false,
      message: error,
    });
  }
};

//old-----------------------------------------------------------------------------------------------------------
// export const getDataRLTigaTitikTiga = (req, res) => {
//   rlTigaTitikTigaHeader
//     .findAll({
//       attributes: ["id", "tahun"],
//       where: {
//         rs_id: req.user.rsId,
//         tahun: req.query.tahun,
//       },
//       include: {
//         model: rlTigaTitikTigaDetail,
//         include: {
//           model: jenisKegiatan,
//         },
//       },
//       order: [[{ model: rlTigaTitikTigaDetail }, "jenis_kegiatan_id", "ASC"]],
//     })
//     .then((results) => {
//       res.status(200).send({
//         status: true,
//         message: "data found",
//         data: results,
//       });
//     })
//     .catch((err) => {
//       res.status(422).send({
//         status: false,
//         message: err,
//       });
//       return;
//     });
// };

// export const getDataRLTigaTitikTigaDetail = (req, res) => {
//   rlTigaTitikTigaDetail
//     .findAll({
//       attributes: [
//         "id",
//         "rl_tiga_titik_tiga_id",
//         "user_id",
//         "jenis_kegiatan_id",
//         "jumlah",
//       ],
//     })
//     .then((results) => {
//       res.status(200).send({
//         status: true,
//         message: "data found",
//         data: results,
//       });
//     })
//     .catch((err) => {
//       res.status(422).send({
//         status: false,
//         message: err,
//       });
//       return;
//     });
// };

// export const getRLTigaTitikTigaById = async (req, res) => {
//   rlTigaTitikTigaDetail
//     .findOne({
//       where: {
//         // rs_id: req.user.rsId,
//         // tahun: req.query.tahun
//         id: req.params.id,
//       },
//       include: {
//         model: jenisKegiatan,
//         // include: {
//         //     model: jenisKegiatan
//         // }
//       },
//     })
//     .then((results) => {
//       res.status(200).send({
//         status: true,
//         message: "data found",
//         data: results,
//       });
//     })
//     .catch((err) => {
//       res.status(422).send({
//         status: false,
//         message: err,
//       });
//       return;
//     });
// };

// export const insertDataRLTigaTitikTiga = async (req, res) => {
//   const schema = Joi.object({
//     tahun: Joi.number().required(),
//     data: Joi.array()
//       .items(
//         Joi.object()
//           .keys({
//             jenisKegiatanId: Joi.number().required(),
//             jumlah: Joi.number().required(),
//           })
//           .required()
//       )
//       .required(),
//   });

//   const { error, value } = schema.validate(req.body);
//   if (error) {
//     res.status(404).send({
//       status: false,
//       message: error.details[0].message,
//     });
//     return;
//   }
//   // console.log(req.user);
//   let transaction;
//   try {
//     transaction = await databaseSIRS.transaction();
//     const resultInsertHeader = await rlTigaTitikTigaHeader.create(
//       {
//         rs_id: req.user.rsId,
//         tahun: req.body.tahun,
//         user_id: req.user.id,
//       },
//       {
//         transaction,
//       }
//     );

//     const dataDetail = req.body.data.map((value, index) => {
//       return {
//         rs_id: req.user.rsId,
//         tahun: req.body.tahun,
//         rl_tiga_titik_tiga_id: resultInsertHeader.id,
//         jenis_kegiatan_id: value.jenisKegiatanId,
//         jumlah: value.jumlah,
//         user_id: req.user.id,
//       };
//     });

//     const resultInsertDetail = await rlTigaTitikTigaDetail.bulkCreate(
//       dataDetail,
//       {
//         transaction,
//         updateOnDuplicate: ["jumlah"],
//       }
//     );

//     await transaction.commit();
//     res.status(201).send({
//       status: true,
//       message: "data created",
//       data: {
//         id: resultInsertHeader.id,
//       },
//     });
//   } catch (error) {
//     console.log(error);
//     if (transaction) {
//       await transaction.rollback();
//     }
//   }
// };

// export const deleteDataRLTigaTitikTiga = async (req, res) => {
//   try {
//     const count = await rlTigaTitikTigaDetail.destroy({
//       where: {
//         id: req.params.id,
//       },
//     });
//     res.status(201).send({
//       status: true,
//       message: "data deleted successfully",
//       data: {
//         deleted_rows: count,
//       },
//     });
//   } catch (error) {
//     res.status(404).send({
//       status: false,
//       message: error,
//     });
//   }
// };

// export const updateDataRLTigaTitikTiga = async (req, res) => {
//   try {
//     const data = req.body;
//     try {
//       const update = await rlTigaTitikTigaDetail.update(data, {
//         where: {
//           id: req.params.id,
//         },
//       });
//       res.status(201).send({
//         status: true,
//         message: "Data Diperbaharui",
//       });
//     } catch (error) {
//       res.status(400).send({
//         status: false,
//         message: "Gagal Memperbaharui Data",
//       });
//     }
//   } catch (error) {
//     console.log(error.message);
//     res.status(400).send({
//       status: false,
//       message: "Gagal Memperbaharui Data",
//     });
//   }
// };

// ===================================================================
// Tab SATUSEHAT RL 3.3 (lihat services/SatuSehatRL.js untuk alur lengkap)
// API: {{base_url}}/rl33?month_year=YYYY-MM&ihs_organization=.. (base_url = SATUSEHAT_BASE_URL)
// Baris "TOTAL" dari SATUSEHAT tidak dipakai (total dihitung dari baris lain).
// Kolom kategori disimpan (bagian kunci unik tabel) tetapi tidak ditampilkan.
// ===================================================================
const angkaRL33 = (nama) => [nama, nama, (x) => x[nama]];
const satuSehatRL33 = buatSatuSehatRL({
  kode: "rl33",
  label: "RL 3.3",
  path: "/rl33",
  paramBulan: "month_year",
  paramOrg: "ihs_organization",
  daftar: (data) => data.data_pelayanan,
  saring: (x) =>
    String(x.jenis_pelayanan || "").toUpperCase() !== "TOTAL" &&
    String(x.kategori || "").toUpperCase() !== "TOTAL",
  tabel: "rl_tiga_titik_tiga_satusehat",
  kolomBulan: "month_year",
  kolomOrg: "ihs_organization",
  teks: [
    ["kategori", "kategori"],
    ["jenis_pelayanan", "jenis_pelayanan"],
  ],
  angka: [
    "total_pasien_rujukan",
    "total_pasien_non_rujukan",
    "tindak_lanjut_dirawat",
    "tindak_lanjut_dirujuk",
    "tindak_lanjut_pulang",
    "mati_di_igd_laki_laki",
    "mati_di_igd_perempuan",
    "doa_laki_laki",
    "doa_perempuan",
    "luka_luka_laki_laki",
    "luka_luka_perempuan",
    "false_emergency",
  ].map(angkaRL33),
  kunci: ["kategori", "jenis_pelayanan"],
});
export const getRLTigaTitikTigaSatuSehat = satuSehatRL33.getTersimpan;
export const getPratinjauRLTigaTitikTigaSatuSehat = satuSehatRL33.getPratinjau;
export const simpanRLTigaTitikTigaSatuSehat = satuSehatRL33.simpan;
