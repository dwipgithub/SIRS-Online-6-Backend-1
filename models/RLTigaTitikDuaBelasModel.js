import { DataTypes, QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { SpesialisasiRLTigaTitikDuaBelas } from "./RLTigaTitikDuaBelasSpesialisasiModel.js";

export const rlTigaTitikDuaBelasHeader = databaseSIRS.define(
  "rl_tiga_titik_dua_belas",
  {
    rs_id: {
      type: DataTypes.STRING,
    },
    periode: {
      type: DataTypes.DATE,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
  }
);

export const rlTigaTitikDuaBelasDetail = databaseSIRS.define(
  "rl_tiga_titik_dua_belas_detail",
  {
    rs_id: {
      type: DataTypes.STRING,
    },
    periode: {
      type: DataTypes.DATE,
    },
    rl_tiga_titik_dua_belas_id: {
      type: DataTypes.INTEGER,
    },
    rl_tiga_titik_dua_belas_spesialisasi_id: {
      type: DataTypes.INTEGER,
    },
    khusus: {
      type: DataTypes.INTEGER,
    },
    besar: {
      type: DataTypes.INTEGER,
    },
    sedang: {
      type: DataTypes.INTEGER,
    },
    kecil: {
      type: DataTypes.INTEGER,
    },
    total: {
      type: DataTypes.INTEGER,
    },
    user_id: {
      type: DataTypes.INTEGER,
    },
  }
);

export const get = (req, callback) => {
  const sqlSelect =
    "SELECT " +
    "rl_tiga_titik_dua_belas_detail.id, " +
    "rl_tiga_titik_dua_belas_detail.rs_id, " +
    "rl_tiga_titik_dua_belas_detail.periode, " +
    "rl_tiga_titik_dua_belas_spesialisasi.nama_spesialisasi, " +
    "rl_tiga_titik_dua_belas_detail.khusus, " +
    "rl_tiga_titik_dua_belas_detail.besar, " +
    "rl_tiga_titik_dua_belas_detail.sedang, " +
    "rl_tiga_titik_dua_belas_detail.kecil, " +
    "rl_tiga_titik_dua_belas_detail.total ";

  const sqlFrom =
    "FROM " +
    "rl_tiga_titik_dua_belas_detail " +
    "INNER JOIN rl_tiga_titik_dua_belas_spesialisasi " +
    "ON rl_tiga_titik_dua_belas_spesialisasi.id = rl_tiga_titik_dua_belas_detail.rl_tiga_titik_dua_belas_spesialisasi_id ";

  const sqlWhere = "WHERE ";

  const sqlOrder = " ORDER BY rl_tiga_titik_dua_belas_detail.rs_id";

  const filter = [];
  const sqlFilterValue = [];

  const rsId = req.query.rsId || null;
  const periode = req.query.periode || null;

  if (rsId != null) {
    filter.push("rl_tiga_titik_dua_belas_detail.rs_id IN ( ? ) ");
    sqlFilterValue.push(req.query.rsId.split(";"));
  }

  if (periode != null) {
    const customDate = new Date(periode);
    // filter.push("rl_tiga_titik_dua_belas_detail.periode = ?");
    filter.push(
      "YEAR(rl_tiga_titik_dua_belas_detail.periode) = ? AND MONTH(rl_tiga_titik_dua_belas_detail.periode) = ? "
    );
    sqlFilterValue.push(customDate.getFullYear());
    sqlFilterValue.push(customDate.getMonth() + 1);
  }

  let sqlFilter = "";
  filter.forEach((value, index) => {
    if (index == 0) {
      sqlFilter = sqlWhere.concat(value);
    } else if (index > 0) {
      sqlFilter = sqlFilter.concat(" AND ").concat(value);
    }
  });

  const sql = sqlSelect.concat(sqlFrom).concat(sqlFilter).concat(sqlOrder);
  databaseSIRS
    .query(sql, {
      type: QueryTypes.SELECT,
      replacements: sqlFilterValue,
    })
    .then((res) => {
      callback(null, res);
    })
    .catch((error) => {
      callback(error, null);
    });
};

export const show = (id, callback) => {
  const sql =
    "SELECT " +
    "rl_tiga_titik_dua_belas_detail.id, " +
    "rl_tiga_titik_dua_belas_detail.rs_id, " +
    "rl_tiga_titik_dua_belas_detail.periode, " +
    "rl_tiga_titik_dua_belas_spesialisasi.nama_spesialisasi, " +
    "rl_tiga_titik_dua_belas_detail.khusus, " +
    "rl_tiga_titik_dua_belas_detail.besar, " +
    "rl_tiga_titik_dua_belas_detail.sedang, " +
    "rl_tiga_titik_dua_belas_detail.kecil, " +
    "rl_tiga_titik_dua_belas_detail.total " +
    "FROM " +
    "rl_tiga_titik_dua_belas_detail " +
    "INNER JOIN rl_tiga_titik_dua_belas_spesialisasi " +
    "ON rl_tiga_titik_dua_belas_spesialisasi.id = rl_tiga_titik_dua_belas_detail.rl_tiga_titik_dua_belas_spesialisasi_id " +
    "WHERE " +
    "rl_tiga_titik_dua_belas_detail.id = ? ";

  const sqlFilterValue = [id];
  databaseSIRS
    .query(sql, {
      type: QueryTypes.SELECT,
      replacements: sqlFilterValue,
    })
    .then(
      (res) => {
        callback(null, res);
      },
      (error) => {
        throw error;
      }
    )
    .catch((error) => {
      console.error(error);
    });
};

rlTigaTitikDuaBelasHeader.hasMany(rlTigaTitikDuaBelasDetail, {
  foreignKey: "rl_tiga_titik_dua_belas_id",
});

rlTigaTitikDuaBelasDetail.belongsTo(rlTigaTitikDuaBelasHeader, {
  foreignKey: "id",
});

SpesialisasiRLTigaTitikDuaBelas.hasMany(rlTigaTitikDuaBelasDetail, {
  foreignKey: "id",
});

rlTigaTitikDuaBelasDetail.belongsTo(SpesialisasiRLTigaTitikDuaBelas, {
  foreignKey: "rl_tiga_titik_dua_belas_spesialisasi_id",
});

// ===================================================================
// Query untuk tampilan multi-RS dengan pagination per RS
// (dipakai getRLTigaTitikDuaBelas; akses wilayah dicek middleware).
// RL 3.12 bulanan: kolom `periode` bertipe DATE (awal bulan).
// ===================================================================

export const KOLOM_ANGKA_RL312 = ["khusus", "besar", "sedang", "kecil", "total"];

// "2026-1" -> ['2026-01-01', '2026-02-01'] (rentang [awal, akhir) agar index
// pada kolom periode bisa dipakai, berbeda dengan YEAR()/MONTH())
const rentangPeriodeRL312 = (periode) => {
  const [tahun, bulan] = String(periode).split("-").map(Number);
  const pad = (n) => String(n).padStart(2, "0");
  const awal = `${tahun}-${pad(bulan)}-01`;
  const akhir =
    bulan === 12 ? `${tahun + 1}-01-01` : `${tahun}-${pad(bulan + 1)}-01`;
  return [awal, akhir];
};

const WHERE_RS_PERIODE_RL312 =
  "WHERE rl_tiga_titik_dua_belas_detail.rs_id IN ( ? ) " +
  "AND rl_tiga_titik_dua_belas_detail.periode >= ? AND rl_tiga_titik_dua_belas_detail.periode < ? ";

// Daftar kode RS (dari daftarKode) yang punya data pada periode tsb
export const getRSBerdataRL312 = async (daftarKode, periode) => {
  const [awal, akhir] = rentangPeriodeRL312(periode);
  const rows = await databaseSIRS.query(
    "SELECT DISTINCT rl_tiga_titik_dua_belas_detail.rs_id FROM rl_tiga_titik_dua_belas_detail " +
      WHERE_RS_PERIODE_RL312 +
      "ORDER BY rl_tiga_titik_dua_belas_detail.rs_id",
    { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
  );
  return rows.map((r) => String(r.rs_id));
};

// Baris detail untuk beberapa RS (satu halaman); kolom sama dengan `get`
export const getDetailRSRL312 = async (daftarKode, periode) => {
  const [awal, akhir] = rentangPeriodeRL312(periode);
  const sql =
    "SELECT " +
    "rl_tiga_titik_dua_belas_detail.id, " +
    "rl_tiga_titik_dua_belas_detail.rs_id, " +
    "rl_tiga_titik_dua_belas_detail.periode, " +
    "rl_tiga_titik_dua_belas_spesialisasi.nama_spesialisasi, " +
    KOLOM_ANGKA_RL312.map((k) => `rl_tiga_titik_dua_belas_detail.${k}`).join(", ") +
    " FROM rl_tiga_titik_dua_belas_detail " +
    "INNER JOIN rl_tiga_titik_dua_belas_spesialisasi " +
    "ON rl_tiga_titik_dua_belas_spesialisasi.id = rl_tiga_titik_dua_belas_detail.rl_tiga_titik_dua_belas_spesialisasi_id " +
    WHERE_RS_PERIODE_RL312 +
    "ORDER BY rl_tiga_titik_dua_belas_detail.rs_id, rl_tiga_titik_dua_belas_detail.rl_tiga_titik_dua_belas_spesialisasi_id";
  return databaseSIRS.query(sql, {
    type: QueryTypes.SELECT,
    replacements: [daftarKode, awal, akhir],
  });
};

// Total seluruh RS terpilih (tidak terpengaruh pagination)
export const getTotalRSRL312 = async (daftarKode, periode) => {
  const [awal, akhir] = rentangPeriodeRL312(periode);
  const rows = await databaseSIRS.query(
    "SELECT " +
      KOLOM_ANGKA_RL312.map(
        (k) => `COALESCE(SUM(rl_tiga_titik_dua_belas_detail.${k}), 0) AS ${k}`
      ).join(", ") +
      " FROM rl_tiga_titik_dua_belas_detail " +
      "INNER JOIN rl_tiga_titik_dua_belas_spesialisasi " +
      "ON rl_tiga_titik_dua_belas_spesialisasi.id = rl_tiga_titik_dua_belas_detail.rl_tiga_titik_dua_belas_spesialisasi_id " +
      WHERE_RS_PERIODE_RL312,
    { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
  );
  const total = {};
  KOLOM_ANGKA_RL312.forEach((k) => {
    total[k] = Number(rows[0] ? rows[0][k] : 0);
  });
  return total;
};

// rs_id pemilik satu baris detail (untuk middleware cekAksesData)
export const getRsIdDetailRL312 = async (id) => {
  const rows = await databaseSIRS.query(
    "SELECT rs_id FROM rl_tiga_titik_dua_belas_detail WHERE id = ? LIMIT 1",
    { type: QueryTypes.SELECT, replacements: [id] }
  );
  return rows.length ? String(rows[0].rs_id) : null;
};
