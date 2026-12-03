import { DataTypes, QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { RLTigaTitikEmpatBelasJenisKegiatan } from "./RLTigaTitikEmpatBelasJenisKegiatanModel.js";

export const rlTigaTitikEmpatBelas = databaseSIRS.define("rl_tiga_titik_empat_belas", {
  rs_id: {
    type: DataTypes.STRING,
  },
  tahun: {
    type: DataTypes.INTEGER,
  },
  user_id: {
    type: DataTypes.STRING,
  },
});

export const rlTigaTitikEmpatBelasDetail = databaseSIRS.define(
  "rl_tiga_titik_empat_belas_detail",
  {
    rl_tiga_titik_empat_belas_id: {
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
    rl_tiga_titik_empat_belas_jenis_kegiatan_id: {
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

rlTigaTitikEmpatBelas.hasMany(rlTigaTitikEmpatBelasDetail, {
  foreignKey: "rl_tiga_titik_empat_belas_id",
});

rlTigaTitikEmpatBelasDetail.belongsTo(rlTigaTitikEmpatBelas, {
  foreignKey: "id",
});

RLTigaTitikEmpatBelasJenisKegiatan.hasMany(rlTigaTitikEmpatBelasDetail, {
  foreignKey: "id",
});

rlTigaTitikEmpatBelasDetail.belongsTo(RLTigaTitikEmpatBelasJenisKegiatan, { 
  as: 'rl_tiga_titik_empat_belas_jenis_kegiatan',
  foreignKey: "rl_tiga_titik_empat_belas_jenis_kegiatan_id",
});

// ===== Query multi-RS (filter Dinkes/Kemenkes), pola sama dengan RL 3.2 =====
// Periode RL 3.14 bulanan: kolom `tahun` bertipe DATE berisi tanggal awal
// bulan ("YYYY-MM-01"), jadi cukup dibandingkan sama dengan.
const WHERE_RS_PERIODE_RL314 =
  "WHERE rl_tiga_titik_empat_belas_detail.rs_id IN ( ? ) " +
  "AND rl_tiga_titik_empat_belas_detail.tahun = ? ";

// Daftar kode RS (dari daftarKode) yang punya data pada periode tsb
export const getRSBerdataRL314 = async (daftarKode, periode) => {
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT rl_tiga_titik_empat_belas_detail.rs_id " +
      "FROM rl_tiga_titik_empat_belas_detail " +
      WHERE_RS_PERIODE_RL314 +
      "ORDER BY rl_tiga_titik_empat_belas_detail.rs_id",
    { type: QueryTypes.SELECT, replacements: [daftarKode, periode] }
  );
  return rows.map((r) => String(r.rs_id));
};

// Baris detail untuk beberapa RS (satu halaman), terurut per RS lalu jenis kegiatan
export const getDetailRSRL314 = async (daftarKode, periode) =>
  databaseSIRS.query(
    "SELECT " +
      "rl_tiga_titik_empat_belas_detail.id, " +
      "rl_tiga_titik_empat_belas_detail.rs_id, " +
      "rl_tiga_titik_empat_belas_detail.rl_tiga_titik_empat_belas_id, " +
      "rl_tiga_titik_empat_belas_detail.jumlah, " +
      "rl_tiga_titik_empat_belas_jenis_kegiatan.id AS jenis_kegiatan_id, " +
      "rl_tiga_titik_empat_belas_jenis_kegiatan.no AS jenis_kegiatan_no, " +
      "rl_tiga_titik_empat_belas_jenis_kegiatan.nama AS jenis_kegiatan_nama " +
      "FROM rl_tiga_titik_empat_belas_detail " +
      "INNER JOIN rl_tiga_titik_empat_belas_jenis_kegiatan " +
      "ON rl_tiga_titik_empat_belas_jenis_kegiatan.id = rl_tiga_titik_empat_belas_detail.rl_tiga_titik_empat_belas_jenis_kegiatan_id " +
      WHERE_RS_PERIODE_RL314 +
      "ORDER BY rl_tiga_titik_empat_belas_detail.rs_id, rl_tiga_titik_empat_belas_jenis_kegiatan.id",
    { type: QueryTypes.SELECT, replacements: [daftarKode, periode] }
  );

// Total jumlah seluruh RS terpilih (tidak terpengaruh pagination)
export const getTotalRSRL314 = async (daftarKode, periode) => {
  const rows = await databaseSIRS.query(
    "SELECT COALESCE(SUM(rl_tiga_titik_empat_belas_detail.jumlah), 0) AS jumlah " +
      "FROM rl_tiga_titik_empat_belas_detail " +
      WHERE_RS_PERIODE_RL314,
    { type: QueryTypes.SELECT, replacements: [daftarKode, periode] }
  );
  return { jumlah: Number(rows[0] ? rows[0].jumlah : 0) };
};

// rs_id pemilik satu baris detail (untuk middleware cekAksesData)
export const getRsIdDetailRL314 = async (id) => {
  const rows = await databaseSIRS.query(
    "SELECT rs_id FROM rl_tiga_titik_empat_belas_detail WHERE id = ? LIMIT 1",
    { type: QueryTypes.SELECT, replacements: [id] }
  );
  return rows.length ? String(rows[0].rs_id) : null;
};
