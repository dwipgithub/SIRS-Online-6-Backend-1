import { DataTypes, QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { jenisSpesialisTigaTitikSepuluh } from "./JenisSpesialisTigaTitikSepuluh.js";

//new-------------------------------------------------------------------------------------------------------------------------
export const rlTigaTitikSepuluh = databaseSIRS.define("rl_tiga_titik_sepuluh", {
  rs_id: {
    type: DataTypes.STRING,
  },
  tahun: {
    type: DataTypes.INTEGER,
  },
  bulan: {
    type: DataTypes.INTEGER,
  },
  user_id: {
    type: DataTypes.STRING,
  },
});

export const rlTigaTitikSepuluhDetail = databaseSIRS.define(
  "rl_tiga_titik_sepuluh_detail",
  {
    rl_tiga_titik_sepuluh_id: {
      type: DataTypes.INTEGER,
    },
    rs_id: {
      type: DataTypes.STRING,
    },
    tahun: {
      type: DataTypes.INTEGER,
    },
    bulan: {
      type: DataTypes.INTEGER,
    },
    jenis_spesialis_rl_tiga_titik_sepuluh_id: {
      type: DataTypes.INTEGER,
    },
    rm_diterima_puskesmas: {
      type: DataTypes.INTEGER,
    },
    rm_diterima_rs: {
      type: DataTypes.INTEGER,
    },
    rm_diterima_faskes_lain: {
      type: DataTypes.INTEGER,
    },
    rm_diterima_total_rm: {
      type: DataTypes.INTEGER,
    },
    rm_dikembalikan_puskesmas: {
      type: DataTypes.INTEGER,
    },
    rm_dikembalikan_rs: {
      type: DataTypes.INTEGER,
    },
    rm_dikembalikan_faskes_lain: {
      type: DataTypes.INTEGER,
    },
    rm_dikembalikan_total_rm: {
      type: DataTypes.INTEGER,
    },
    keluar_pasien_rujukan: {
      type: DataTypes.INTEGER,
    },
    keluar_pasien_datang_sendiri: {
      type: DataTypes.INTEGER,
    },
    keluar_total_keluar: {
      type: DataTypes.INTEGER,
    },
    keluar_diterima_kembali: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
  }
);

rlTigaTitikSepuluh.hasMany(rlTigaTitikSepuluhDetail, {
  foreignKey: "rl_tiga_titik_sepuluh_id",
});

rlTigaTitikSepuluhDetail.belongsTo(rlTigaTitikSepuluh, {
  foreignKey: "id",
});

jenisSpesialisTigaTitikSepuluh.hasMany(rlTigaTitikSepuluhDetail, {
  foreignKey: "id",
});

rlTigaTitikSepuluhDetail.belongsTo(jenisSpesialisTigaTitikSepuluh, {
  as: "jenis_spesialis_rl_tiga_titik_sepuluh",
  foreignKey: "jenis_spesialis_rl_tiga_titik_sepuluh_id",
});

//old-------------------------------------------------------------------------------------------------------------------------
// export const rlTigaTitikSepuluhHeader = databaseSIRS.define(
//   "rl_tiga_titik_sepuluh",
//   {
//     rs_id: {
//       type: DataTypes.STRING,
//     },
//     tahun: {
//       type: DataTypes.INTEGER,
//     },
//     user_id: {
//       type: DataTypes.INTEGER,
//     },
//   }
// );

// export const rlTigaTitikSepuluhDetail = databaseSIRS.define(
//   "rl_tiga_titik_sepuluh_detail",
//   {
//     rl_tiga_titik_sepuluh_id: {
//       type: DataTypes.INTEGER,
//     },
//     rs_id: {
//       type: DataTypes.INTEGER,
//     },
//     tahun: {
//       type: DataTypes.INTEGER,
//     },
//     jenis_kegiatan_id: {
//       type: DataTypes.INTEGER,
//     },
//     jumlah: {
//       type: DataTypes.INTEGER,
//     },
//     user_id: {
//       type: DataTypes.INTEGER,
//     },
//   }
// );

// export const jenisKegiatan = databaseSIRS.define("jenis_kegiatan", {
//   nama: {
//     type: DataTypes.STRING,
//   },
//   no: {
//     type: DataTypes.NUMBER,
//   },
// });

// rlTigaTitikSepuluhHeader.hasMany(rlTigaTitikSepuluhDetail, {
//   foreignKey: "rl_tiga_titik_sepuluh_id",
// });

// rlTigaTitikSepuluhDetail.belongsTo(rlTigaTitikSepuluhHeader, {
//   foreignKey: "id",
// });

// jenisKegiatan.hasMany(rlTigaTitikSepuluhDetail, {
//   foreignKey: "id",
// });
// rlTigaTitikSepuluhDetail.belongsTo(jenisKegiatan, {
//   foreignKey: "jenis_kegiatan_id",
// });

// ===================================================================
// Query untuk tampilan multi-RS dengan pagination per RS
// (dipakai getDataRLTigaTitikSepuluh; akses wilayah dicek middleware).
// Kolom `tahun` di tabel detail bertipe DATE (YYYY-MM-DD) dan `bulan`
// berisi angka bulan, jadi periode difilter dengan rentang tanggal tahun
// tsb + kolom bulan (index pada `tahun` tetap terpakai).
// ===================================================================

// Kolom angka yang dijumlahkan untuk total
export const KOLOM_ANGKA_RL310 = [
  "rm_diterima_puskesmas",
  "rm_diterima_rs",
  "rm_diterima_faskes_lain",
  "rm_diterima_total_rm",
  "rm_dikembalikan_puskesmas",
  "rm_dikembalikan_rs",
  "rm_dikembalikan_faskes_lain",
  "rm_dikembalikan_total_rm",
  "keluar_pasien_rujukan",
  "keluar_pasien_datang_sendiri",
  "keluar_total_keluar",
  "keluar_diterima_kembali",
];

const WHERE_RS_PERIODE_RL310 =
  "WHERE rl_tiga_titik_sepuluh_detail.rs_id IN ( ? ) " +
  "AND rl_tiga_titik_sepuluh_detail.tahun >= ? AND rl_tiga_titik_sepuluh_detail.tahun < ? " +
  "AND rl_tiga_titik_sepuluh_detail.bulan = ? ";

// [daftarKode, awal tahun, awal tahun berikutnya, bulan]
const nilaiFilterRL310 = (daftarKode, tahun, bulan) => [
  daftarKode,
  `${Number(tahun)}-01-01`,
  `${Number(tahun) + 1}-01-01`,
  Number(bulan),
];

// Daftar kode RS (dari daftarKode) yang punya data pada periode tsb
export const getRSBerdataRL310 = async (daftarKode, tahun, bulan) => {
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT rl_tiga_titik_sepuluh_detail.rs_id FROM rl_tiga_titik_sepuluh_detail " +
      WHERE_RS_PERIODE_RL310 +
      "ORDER BY rl_tiga_titik_sepuluh_detail.rs_id",
    {
      type: QueryTypes.SELECT,
      replacements: nilaiFilterRL310(daftarKode, tahun, bulan),
    }
  );
  return rows.map((r) => String(r.rs_id));
};

// Baris detail untuk beberapa RS (satu halaman), urut nomor spesialisasi
export const getDetailRSRL310 = async (daftarKode, tahun, bulan) => {
  const sql =
    "SELECT " +
    "rl_tiga_titik_sepuluh_detail.id, " +
    "rl_tiga_titik_sepuluh_detail.rs_id, " +
    "rl_tiga_titik_sepuluh_detail.rl_tiga_titik_sepuluh_id, " +
    "YEAR(rl_tiga_titik_sepuluh_detail.tahun) AS tahun, " +
    "rl_tiga_titik_sepuluh_detail.bulan, " +
    "rl_tiga_titik_sepuluh_detail.jenis_spesialis_rl_tiga_titik_sepuluh_id, " +
    "rl_tiga_titik_sepuluh_jenis_spesialis.no AS jenis_spesialis_no, " +
    "rl_tiga_titik_sepuluh_jenis_spesialis.nama AS jenis_spesialis_nama, " +
    KOLOM_ANGKA_RL310.map((k) => `rl_tiga_titik_sepuluh_detail.${k}`).join(", ") +
    " FROM rl_tiga_titik_sepuluh_detail " +
    "LEFT JOIN rl_tiga_titik_sepuluh_jenis_spesialis " +
    "ON rl_tiga_titik_sepuluh_jenis_spesialis.id = rl_tiga_titik_sepuluh_detail.jenis_spesialis_rl_tiga_titik_sepuluh_id " +
    WHERE_RS_PERIODE_RL310 +
    // kolom `no` bertipe varchar: diurutkan sebagai angka (1, 2, .., 10)
    "ORDER BY rl_tiga_titik_sepuluh_detail.rs_id, CAST(rl_tiga_titik_sepuluh_jenis_spesialis.no AS UNSIGNED), rl_tiga_titik_sepuluh_detail.id";
  const rows = await databaseSIRS.query(sql, {
    type: QueryTypes.SELECT,
    replacements: nilaiFilterRL310(daftarKode, tahun, bulan),
  });
  // Objek bersarang jenis spesialis dipertahankan (bentuk lama dari
  // findAll + include) agar kode yang membaca field ini tidak rusak.
  return rows.map((r) => ({
    ...r,
    jenis_spesialis_rl_tiga_titik_sepuluh: {
      id: r.jenis_spesialis_rl_tiga_titik_sepuluh_id,
      no: r.jenis_spesialis_no,
      nama: r.jenis_spesialis_nama,
    },
  }));
};

// Total seluruh RS terpilih (tidak terpengaruh pagination)
export const getTotalRSRL310 = async (daftarKode, tahun, bulan) => {
  const sql =
    "SELECT " +
    KOLOM_ANGKA_RL310.map(
      (k) => `COALESCE(SUM(rl_tiga_titik_sepuluh_detail.${k}), 0) AS ${k}`
    ).join(", ") +
    " FROM rl_tiga_titik_sepuluh_detail " +
    WHERE_RS_PERIODE_RL310;
  const rows = await databaseSIRS.query(sql, {
    type: QueryTypes.SELECT,
    replacements: nilaiFilterRL310(daftarKode, tahun, bulan),
  });
  const total = {};
  KOLOM_ANGKA_RL310.forEach((k) => {
    total[k] = Number(rows[0] ? rows[0][k] : 0);
  });
  return total;
};

// rs_id pemilik satu baris detail (untuk middleware cekAksesData)
export const getRsIdDetailRL310 = async (id) => {
  const rows = await databaseSIRS.query(
    "SELECT rs_id FROM rl_tiga_titik_sepuluh_detail WHERE id = ? LIMIT 1",
    { type: QueryTypes.SELECT, replacements: [id] }
  );
  return rows.length ? String(rows[0].rs_id) : null;
};
