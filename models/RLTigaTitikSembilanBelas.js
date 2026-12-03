import { DataTypes, QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { golonganObatTigaTitikSembilanBelas } from "./GolonganObatTigaTitikSembilanBelas.js";

//new------------------------------------------------------------------------------------------------------------------
export const rlTigaTitikSembilanBelas = databaseSIRS.define(
  "rl_tiga_titik_sembilan_belas",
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

export const rlTigaTitikSembilanBelasDetail = databaseSIRS.define(
  "rl_tiga_titik_sembilan_belas_detail",
  {
    rl_tiga_titik_sembilan_belas_id: {
      type: DataTypes.INTEGER,
    },
    rs_id: {
      type: DataTypes.STRING,
    },
    tahun: {
      type: DataTypes.INTEGER,
    },
    golongan_obat_rl_tiga_titik_sembilan_belas_id: {
      type: DataTypes.INTEGER,
    },
    ranap_pasien_keluar: {
      type: DataTypes.INTEGER,
    },
    ranap_lama_dirawat: {
      type: DataTypes.INTEGER,
    },
    jumlah_pasien_rajal: {
      type: DataTypes.INTEGER,
    },
    rajal_lab: {
      type: DataTypes.INTEGER,
    },
    rajal_radiologi: {
      type: DataTypes.INTEGER,
    },
    rajal_lain_lain: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
  }
);

rlTigaTitikSembilanBelas.hasMany(rlTigaTitikSembilanBelasDetail, {
  foreignKey: "rl_tiga_titik_sembilan_belas_id",
});

rlTigaTitikSembilanBelasDetail.belongsTo(rlTigaTitikSembilanBelas, {
  foreignKey: "id",
});

golonganObatTigaTitikSembilanBelas.hasMany(rlTigaTitikSembilanBelasDetail, {
  foreignKey: "id",
});

rlTigaTitikSembilanBelasDetail.belongsTo(golonganObatTigaTitikSembilanBelas, {
  as: "golongan_obat_rl_tiga_titik_sembilan_belas",
  foreignKey: "golongan_obat_rl_tiga_titik_sembilan_belas_id",
});

// ===== Tampilan banyak RS (filter Dinkes/Kemenkes), pola sama dengan RL 3.2 =====
// RL 3.19 tahunan: kolom `tahun`. Parameter tahun boleh kosong (perilaku
// lama: semua tahun), maka filter tahun hanya ditambahkan bila ada.

const whereRSTahunRL319 = (daftarKode, tahun) => {
  const sql = ["rl_tiga_titik_sembilan_belas_detail.rs_id IN ( ? )"];
  const nilai = [daftarKode];
  if (tahun != null) {
    sql.push("rl_tiga_titik_sembilan_belas_detail.tahun = ?");
    nilai.push(tahun);
  }
  return { sql: "WHERE " + sql.join(" AND ") + " ", nilai };
};

// Daftar kode RS (dari daftarKode) yang punya data detail pada tahun tsb
export const getRSBerdata = async (daftarKode, tahun) => {
  const w = whereRSTahunRL319(daftarKode, tahun);
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT rl_tiga_titik_sembilan_belas_detail.rs_id " +
      "FROM rl_tiga_titik_sembilan_belas_detail " +
      w.sql +
      "ORDER BY rl_tiga_titik_sembilan_belas_detail.rs_id",
    { type: QueryTypes.SELECT, replacements: w.nilai }
  );
  return rows.map((r) => String(r.rs_id));
};

export const KOLOM_ANGKA_RL319 = [
  "ranap_pasien_keluar",
  "ranap_lama_dirawat",
  "jumlah_pasien_rajal",
  "rajal_lab",
  "rajal_radiologi",
  "rajal_lain_lain",
];

// Total seluruh RS terpilih (tidak terpengaruh pagination). Baris induk
// no "2" (Asuransi) dan "4" (Gratis) adalah jumlah dari sub-barisnya, jadi
// tidak ikut dijumlahkan (sama dengan perhitungan total di frontend).
export const getTotalRS = async (daftarKode, tahun) => {
  const w = whereRSTahunRL319(daftarKode, tahun);
  const rows = await databaseSIRS.query(
    "SELECT " +
      KOLOM_ANGKA_RL319.map(
        (k) => `COALESCE(SUM(rl_tiga_titik_sembilan_belas_detail.${k}), 0) AS ${k}`
      ).join(", ") +
      " FROM rl_tiga_titik_sembilan_belas_detail " +
      "INNER JOIN rl_tiga_titik_sembilan_belas_golongan_obat " +
      "ON rl_tiga_titik_sembilan_belas_golongan_obat.id = " +
      "rl_tiga_titik_sembilan_belas_detail.golongan_obat_rl_tiga_titik_sembilan_belas_id " +
      w.sql +
      "AND rl_tiga_titik_sembilan_belas_golongan_obat.no NOT IN ('2', '4')",
    { type: QueryTypes.SELECT, replacements: w.nilai }
  );
  const total = {};
  KOLOM_ANGKA_RL319.forEach((k) => {
    total[k] = Number(rows[0] ? rows[0][k] : 0);
  });
  return total;
};

// rs_id pemilik satu baris detail (untuk middleware cekAksesData)
export const getRsIdDetailRL319 = async (id) => {
  const rows = await databaseSIRS.query(
    "SELECT rs_id FROM rl_tiga_titik_sembilan_belas_detail WHERE id = ? LIMIT 1",
    { type: QueryTypes.SELECT, replacements: [id] }
  );
  return rows.length ? String(rows[0].rs_id) : null;
};
