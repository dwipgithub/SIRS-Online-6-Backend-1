import { DataTypes, QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { jenisKegiatanTigaTitikLimaBelas } from "./JenisKegiatanTigaTitikLimaBelas.js";

//new------------------------------------------------------------------------------------------------------------------

export const rlTigaTitikLimaBelas = databaseSIRS.define(
  "rl_tiga_titik_lima_belas",
  {
    rs_id: {
      type: DataTypes.STRING,
    },
    tahun: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.STRING,
    },
  }
);

export const rlTigaTitikLimaBelasDetail = databaseSIRS.define(
  "rl_tiga_titik_lima_belas_detail",
  {
    rl_tiga_titik_lima_belas_id: {
      type: DataTypes.INTEGER,
    },
    rs_id: {
      type: DataTypes.STRING,
    },
    tahun: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
    jenis_kegiatan_rl_tiga_titik_lima_belas_id: {
      type: DataTypes.INTEGER,
    },
    laki: {
      type: DataTypes.INTEGER,
    },
    perempuan: {
      type: DataTypes.INTEGER,
    },
    jumlah: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
  }
);

rlTigaTitikLimaBelas.hasMany(rlTigaTitikLimaBelasDetail, {
  foreignKey: "rl_tiga_titik_lima_belas_id",
});

rlTigaTitikLimaBelasDetail.belongsTo(rlTigaTitikLimaBelas, {
  foreignKey: "id",
});

jenisKegiatanTigaTitikLimaBelas.hasMany(rlTigaTitikLimaBelasDetail, {
  foreignKey: "id",
});

rlTigaTitikLimaBelasDetail.belongsTo(jenisKegiatanTigaTitikLimaBelas, {
  as: "jenis_kegiatan_rl_tiga_titik_lima_belas",
  foreignKey: "jenis_kegiatan_rl_tiga_titik_lima_belas_id",
});

//old------------------------------------------------------------------------------------------------------------------
// export const rlTigaTitikLimaBelasHeader = databaseSIRS.define('rl_tiga_titik_lima_belas',
//     {
//         rs_id: {
//             type: DataTypes.STRING
//         },
//         tahun: {
//             type: DataTypes.INTEGER
//         },
//         user_id: {
//             type: DataTypes.INTEGER
//         },
//     }
// )

// export const rlTigaTitikLimaBelasDetail = databaseSIRS.define('rl_tiga_titik_lima_belas_detail',{
//     rl_tiga_titik_lima_belas_id: {
//         type: DataTypes.INTEGER
//     },
//     rs_id: {
//         type: DataTypes.INTEGER
//     },
//     tahun: {
//         type: DataTypes.INTEGER
//     },
//     cara_pembayaran_id: {
//         type: DataTypes.INTEGER
//     },
//     pasien_rawat_inap_jpk: {
//         type: DataTypes.INTEGER
//     },
//     pasien_rawat_inap_jld: {
//         type: DataTypes.INTEGER
//     },
//     jumlah_pasien_rawat_jalan: {
//         type: DataTypes.INTEGER
//     },
//     jumlah_pasien_rawat_jalan_lab: {
//         type: DataTypes.INTEGER
//     },
//     jumlah_pasien_rawat_jalan_rad: {
//         type: DataTypes.INTEGER
//     },
//     jumlah_pasien_rawat_jalan_ll: {
//         type: DataTypes.INTEGER
//     },
//     user_id: {
//         type: DataTypes.INTEGER
//     }
// })

// export const caraPembayaran = databaseSIRS.define('cara_pembayaran',
//     {
//         nama: {
//             type: DataTypes.STRING
//         },
//         no: {
//             type: DataTypes.STRING
//         },
//     }
// )

// rlTigaTitikLimaBelasHeader.hasMany(rlTigaTitikLimaBelasDetail, {
//     foreignKey:'rl_tiga_titik_lima_belas_id'
// })

// rlTigaTitikLimaBelasDetail.belongsTo(rlTigaTitikLimaBelasHeader, {
//     foreignKey:'id'
// })

// caraPembayaran.hasMany(rlTigaTitikLimaBelasDetail, {
//     foreignKey:'id'
// })
// rlTigaTitikLimaBelasDetail.belongsTo(caraPembayaran, {
//     foreignKey:'cara_pembayaran_id'
// })

// ===== Query multi-RS (filter Dinkes/Kemenkes), pola sama dengan RL 3.2 =====
// Periode RL 3.15 tahunan: kolom `tahun` bertipe INT (mis. 2026).
const WHERE_RS_PERIODE_RL315 =
  "WHERE rl_tiga_titik_lima_belas_detail.rs_id IN ( ? ) " +
  "AND rl_tiga_titik_lima_belas_detail.tahun = ? ";

// Daftar kode RS (dari daftarKode) yang punya data pada tahun tsb
export const getRSBerdataRL315 = async (daftarKode, tahun) => {
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT rl_tiga_titik_lima_belas_detail.rs_id " +
      "FROM rl_tiga_titik_lima_belas_detail " +
      WHERE_RS_PERIODE_RL315 +
      "ORDER BY rl_tiga_titik_lima_belas_detail.rs_id",
    { type: QueryTypes.SELECT, replacements: [daftarKode, tahun] }
  );
  return rows.map((r) => String(r.rs_id));
};

// Baris detail untuk beberapa RS (satu halaman), terurut per RS lalu nomor kegiatan
export const getDetailRSRL315 = async (daftarKode, tahun) =>
  databaseSIRS.query(
    "SELECT " +
      "rl_tiga_titik_lima_belas_detail.id, " +
      "rl_tiga_titik_lima_belas_detail.rs_id, " +
      "rl_tiga_titik_lima_belas_detail.tahun, " +
      "rl_tiga_titik_lima_belas_detail.rl_tiga_titik_lima_belas_id, " +
      "rl_tiga_titik_lima_belas_detail.jenis_kegiatan_rl_tiga_titik_lima_belas_id, " +
      "rl_tiga_titik_lima_belas_detail.laki, " +
      "rl_tiga_titik_lima_belas_detail.perempuan, " +
      "rl_tiga_titik_lima_belas_detail.jumlah, " +
      "rl_tiga_titik_lima_belas_jenis_kegiatan.id AS jenis_kegiatan_id, " +
      "rl_tiga_titik_lima_belas_jenis_kegiatan.no AS jenis_kegiatan_no, " +
      "rl_tiga_titik_lima_belas_jenis_kegiatan.nama AS jenis_kegiatan_nama " +
      "FROM rl_tiga_titik_lima_belas_detail " +
      "INNER JOIN rl_tiga_titik_lima_belas_jenis_kegiatan " +
      "ON rl_tiga_titik_lima_belas_jenis_kegiatan.id = rl_tiga_titik_lima_belas_detail.jenis_kegiatan_rl_tiga_titik_lima_belas_id " +
      WHERE_RS_PERIODE_RL315 +
      "ORDER BY rl_tiga_titik_lima_belas_detail.rs_id, rl_tiga_titik_lima_belas_jenis_kegiatan.no",
    { type: QueryTypes.SELECT, replacements: [daftarKode, tahun] }
  );

// Total seluruh RS terpilih (tidak terpengaruh pagination)
export const getTotalRSRL315 = async (daftarKode, tahun) => {
  const rows = await databaseSIRS.query(
    "SELECT " +
      "COALESCE(SUM(rl_tiga_titik_lima_belas_detail.laki), 0) AS laki, " +
      "COALESCE(SUM(rl_tiga_titik_lima_belas_detail.perempuan), 0) AS perempuan, " +
      "COALESCE(SUM(rl_tiga_titik_lima_belas_detail.jumlah), 0) AS jumlah " +
      "FROM rl_tiga_titik_lima_belas_detail " +
      WHERE_RS_PERIODE_RL315,
    { type: QueryTypes.SELECT, replacements: [daftarKode, tahun] }
  );
  const r = rows[0] || {};
  return {
    laki: Number(r.laki || 0),
    perempuan: Number(r.perempuan || 0),
    jumlah: Number(r.jumlah || 0),
  };
};

// rs_id pemilik satu baris detail (untuk middleware cekAksesData)
export const getRsIdDetailRL315 = async (id) => {
  const rows = await databaseSIRS.query(
    "SELECT rs_id FROM rl_tiga_titik_lima_belas_detail WHERE id = ? LIMIT 1",
    { type: QueryTypes.SELECT, replacements: [id] }
  );
  return rows.length ? String(rows[0].rs_id) : null;
};
