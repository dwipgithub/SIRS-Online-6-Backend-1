import { DataTypes, QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { RLTigaTitikDelapanPemeriksaan, RLTigaTitikDelapanPemeriksaanGroup, RLTigaTitikDelapanPemeriksaanGroupHeader } from "./RLTigaTitikDelapanPemeriksaanModel.js";

export const rlTigaTitikDelapan = databaseSIRS.define("rl_tiga_titik_delapan", {
  rs_id: {
    type: DataTypes.STRING,
  },
  periode: {
    type: DataTypes.DATEONLY,
  },
  user_id: {
    type: DataTypes.STRING,
  },
});

export const rlTigaTitikDelapanDetail = databaseSIRS.define(
  "rl_tiga_titik_delapan_detail",
  {
    rl_tiga_titik_delapan_id: {
      type: DataTypes.INTEGER,
    },
    rs_id: {
      type: DataTypes.STRING,
    },
    periode: {
      type: DataTypes.DATEONLY,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
    rl_tiga_titik_delapan_pemeriksaan_id: {
      type: DataTypes.INTEGER,
    },
    jumlahLaki: {
      type: DataTypes.INTEGER,
    },
    jumlahPerempuan: {
      type: DataTypes.INTEGER,
    },
    rataLaki: {
      type: DataTypes.DECIMAL(10,3),
    },
    rataPerempuan: {
      type: DataTypes.DECIMAL(10,3),
    }
  }
);

rlTigaTitikDelapan.hasMany(rlTigaTitikDelapanDetail, {
  foreignKey: "rl_tiga_titik_delapan_id",
});

rlTigaTitikDelapanDetail.belongsTo(rlTigaTitikDelapan, {
  foreignKey: "id",
});

RLTigaTitikDelapanPemeriksaan.hasMany(rlTigaTitikDelapanDetail, {
  foreignKey: "id",
});

rlTigaTitikDelapanDetail.belongsTo(RLTigaTitikDelapanPemeriksaan, {
  foreignKey: "rl_tiga_titik_delapan_pemeriksaan_id",
});

RLTigaTitikDelapanPemeriksaanGroup.hasMany(RLTigaTitikDelapanPemeriksaan, {
  foreignKey: "id",
});

RLTigaTitikDelapanPemeriksaan.belongsTo(RLTigaTitikDelapanPemeriksaanGroup, {
  foreignKey: "rl_tiga_titik_delapan_group_pemeriksaan_id",
});

RLTigaTitikDelapanPemeriksaanGroupHeader.hasMany(RLTigaTitikDelapanPemeriksaanGroup, {
  foreignKey: "id",
});

RLTigaTitikDelapanPemeriksaanGroup.belongsTo(RLTigaTitikDelapanPemeriksaanGroupHeader, {
  foreignKey: "rl_tiga_titik_delapan_group_pemeriksaan_header_id",
});

// ===================================================================
// Query untuk tampilan multi-RS dengan pagination per RS
// (dipakai getDataRLTigaTitikDelapanDetailPemeriksaan; akses wilayah
// sudah dicek middleware). Pola sama dengan models/RLTigaTitikDuaModel.js.
// ===================================================================

// "2026-1" / "2026-01" -> ['2026-01-01', '2026-02-01'] (rentang [awal, akhir)
// agar index pada kolom periode bisa dipakai)
const rentangPeriode = (periode) => {
  const [tahun, bulan] = String(periode).split("-").map(Number);
  const pad = (n) => String(n).padStart(2, "0");
  const awal = `${tahun}-${pad(bulan)}-01`;
  const akhir = bulan === 12 ? `${tahun + 1}-01-01` : `${tahun}-${pad(bulan + 1)}-01`;
  return [awal, akhir];
};

const WHERE_RS_PERIODE =
  "WHERE rl_tiga_titik_delapan_detail.rs_id IN ( ? ) " +
  "AND rl_tiga_titik_delapan_detail.periode >= ? AND rl_tiga_titik_delapan_detail.periode < ? ";

// Daftar kode RS (dari daftarKode) yang punya data RL 3.8 pada periode tsb
export const getRSBerdataRL38 = async (daftarKode, periode) => {
  const [awal, akhir] = rentangPeriode(periode);
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT rl_tiga_titik_delapan_detail.rs_id FROM rl_tiga_titik_delapan_detail " +
      WHERE_RS_PERIODE +
      "ORDER BY rl_tiga_titik_delapan_detail.rs_id",
    { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
  );
  return rows.map((r) => String(r.rs_id));
};

// Baris detail untuk beberapa RS (satu halaman). Hasil dibentuk ulang
// menjadi struktur bersarang yang sama dengan hasil Sequelize lama
// (rl_tiga_titik_delapan_pemeriksaan -> group -> header) agar halaman
// yang membaca format lama tetap jalan.
export const getDetailRSRL38 = async (daftarKode, periode) => {
  const [awal, akhir] = rentangPeriode(periode);
  const sql =
    "SELECT " +
    "rl_tiga_titik_delapan_detail.id, " +
    "rl_tiga_titik_delapan_detail.rs_id, " +
    "rl_tiga_titik_delapan_detail.rl_tiga_titik_delapan_id, " +
    "rl_tiga_titik_delapan_detail.jumlahLaki, " +
    "rl_tiga_titik_delapan_detail.jumlahPerempuan, " +
    "rl_tiga_titik_delapan_detail.rataLaki, " +
    "rl_tiga_titik_delapan_detail.rataPerempuan, " +
    "p.id AS p_id, p.no AS p_no, p.nama AS p_nama, " +
    "g.id AS g_id, g.no AS g_no, g.nama AS g_nama, " +
    "h.id AS h_id, h.no AS h_no, h.nama AS h_nama " +
    "FROM rl_tiga_titik_delapan_detail " +
    "INNER JOIN rl_tiga_titik_delapan_pemeriksaan p " +
    "ON p.id = rl_tiga_titik_delapan_detail.rl_tiga_titik_delapan_pemeriksaan_id " +
    "LEFT OUTER JOIN rl_tiga_titik_delapan_group_pemeriksaan g " +
    "ON g.id = p.rl_tiga_titik_delapan_group_pemeriksaan_id " +
    "LEFT OUTER JOIN rl_tiga_titik_delapan_group_pemeriksaan_header h " +
    "ON h.id = g.rl_tiga_titik_delapan_group_pemeriksaan_header_id " +
    WHERE_RS_PERIODE +
    "ORDER BY rl_tiga_titik_delapan_detail.rs_id, p.id";
  const rows = await databaseSIRS.query(sql, {
    type: QueryTypes.SELECT,
    replacements: [daftarKode, awal, akhir],
  });
  return rows.map((r) => ({
    id: r.id,
    rs_id: String(r.rs_id),
    rl_tiga_titik_delapan_id: r.rl_tiga_titik_delapan_id,
    jumlahLaki: r.jumlahLaki,
    jumlahPerempuan: r.jumlahPerempuan,
    rataLaki: r.rataLaki,
    rataPerempuan: r.rataPerempuan,
    rl_tiga_titik_delapan_pemeriksaan: {
      id: r.p_id,
      no: r.p_no,
      nama: r.p_nama,
      rl_tiga_titik_delapan_group_pemeriksaan: {
        id: r.g_id,
        no: r.g_no,
        nama: r.g_nama,
        rl_tiga_titik_delapan_group_pemeriksaan_header: {
          id: r.h_id,
          no: r.h_no,
          nama: r.h_nama,
        },
      },
    },
  }));
};

// rs_id milik satu baris detail (untuk cekAksesData pada endpoint ber-:id)
export const getRsIdDetailRL38 = async (id) => {
  const rows = await databaseSIRS.query(
    "SELECT rs_id FROM rl_tiga_titik_delapan_detail WHERE id = ? LIMIT 1",
    { type: QueryTypes.SELECT, replacements: [id] }
  );
  return rows.length ? String(rows[0].rs_id) : null;
};
