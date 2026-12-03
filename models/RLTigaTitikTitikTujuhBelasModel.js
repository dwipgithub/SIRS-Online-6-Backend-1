import { DataTypes, QueryTypes } from "sequelize"
import { databaseSIRS } from '../config/Database.js'

export const rlTigaTitikTujuhBelas= databaseSIRS.define(
    "rl_tiga_titik_tujuh_belas",
    {
      rs_id: {
        type: DataTypes.STRING,
      },
      periode: {
        type: DataTypes.INTEGER,
      },
      user_id: {
        type: DataTypes.INTEGER,
      },
      
   
    },
  );
  
  export const rlTigaTitikTujuhBelasDetail = databaseSIRS.define(
    "rl_tiga_titik_tujuh_belas_detail",
    {
      rl_tiga_titik_tujuh_belas_id: {
        type: DataTypes.INTEGER,
      },
      user_id: {
        type: DataTypes.INTEGER,
      },
      golongan_obat_id: {
        type: DataTypes.INTEGER,
      },
      jumlah_item_obat: {
        type: DataTypes.INTEGER,
      },
      jumlah_item_obat_rs: {
        type: DataTypes.INTEGER,
      },
      
      periode: {
        type: DataTypes.INTEGER,
      },
      rs_id: {
        type: DataTypes.INTEGER,
      },
    //   created_at: {
    //     type: DataTypes.DATE,
    //   },
    //   modified_at: {
    //     type: DataTypes.DATE,
    //   },
    },
   
  );
  export const golonganObatRLTigaTitikTujuhBelas = databaseSIRS.define('rl_tiga_titik_tujuh_belas_golongan_obat', 
    {
        nama: {
            type: DataTypes.STRING
        },
        no: {
          type: DataTypes.NUMBER
      },
    }
)

export const get = (req, callback) => { 
  const sqlSelect = 'SELECT ' +
      'rl_tiga_titik_tujuh_belas_detail.id, ' +
      'rl_tiga_titik_tujuh_belas_detail.rs_id, ' +
      'rl_tiga_titik_tujuh_belas_golongan_obat.no as no_golongan_obat, ' +
      'rl_tiga_titik_tujuh_belas_golongan_obat.nama as nama_golongan_obat, ' +
      'rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat, ' +
      'rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat_rs '
  
  const sqlFrom = 'FROM ' +
      'rl_tiga_titik_tujuh_belas_detail ' +
      'INNER JOIN rl_tiga_titik_tujuh_belas_golongan_obat ' +
      'ON rl_tiga_titik_tujuh_belas_golongan_obat.id = rl_tiga_titik_tujuh_belas_detail.golongan_obat_id ' 

  const sqlWhere = 'WHERE '

  const sqlOrder = 'ORDER BY rl_tiga_titik_tujuh_belas_detail.rs_id'

  const filter = []
  const sqlFilterValue = []

  const rsId = req.query.rsId || null
  const periode = req.query.periode || null

  if (rsId != null) {
      filter.push("rl_tiga_titik_tujuh_belas_detail.rs_id IN ( ? ) ")
      sqlFilterValue.push(req.query.rsId.split(';'))
  }

  if (periode != null) {
      const customDate = new Date(periode)
      filter.push("rl_tiga_titik_tujuh_belas_detail.periode = ? ")
      sqlFilterValue.push(customDate.getFullYear())
      // sqlFilterValue.push(customDate.getMonth() + 1)
  }

  let sqlFilter = ''
  filter.forEach((value, index) => {
      if (index == 0) {
          sqlFilter = sqlWhere.concat(value)
      } else if (index > 0) {
          sqlFilter = sqlFilter.concat(' AND ').concat(value)
      }
  })

  const sql = sqlSelect.concat(sqlFrom).concat(sqlFilter).concat(sqlOrder)
  databaseSIRS.query(sql, {
      type: QueryTypes.SELECT,
      replacements: sqlFilterValue
  })
  .then((res) => {
      callback(null, res)
  })
  .catch((error) => {
      callback(error, null)
  })
}

export const show = (id, callback) => {
  const sql = 'SELECT ' +
  'rl_tiga_titik_tujuh_belas_detail.id, ' +
  'rl_tiga_titik_tujuh_belas_detail.rs_id, ' +
  'rl_tiga_titik_tujuh_belas_golongan_obat.no as no_golongan_obat, ' +
  'rl_tiga_titik_tujuh_belas_golongan_obat.nama as nama_golongan_obat, ' +
  'rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat, ' +
  'rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat_rs ' +
  'FROM ' +
  'rl_tiga_titik_tujuh_belas_detail ' +
  'INNER JOIN rl_tiga_titik_tujuh_belas_golongan_obat ' +
  'ON rl_tiga_titik_tujuh_belas_golongan_obat.id = rl_tiga_titik_tujuh_belas_detail.golongan_obat_id '  +
  'WHERE ' +
      'rl_tiga_titik_tujuh_belas_detail.id = ? '

  const sqlFilterValue = [id]
  databaseSIRS.query(sql, {
      type: QueryTypes.SELECT,
      replacements: sqlFilterValue
  })
  .then(
      (res) => {
          callback(null, res)
      },(error) => {
          throw error
      }
  )
  .catch((error) => {
          console.error(error)
      }
  )
}




// rlTigaTitikTujuhBelas.hasMany(rlTigaTitikTujuhBelasDetail, {
//     foreignKey:'rl_tiga_titik_tujuh_belas_id'
// })
// rlTigaTitikTujuhBelasDetail.belongsTo(rlTigaTitikTujuhBelas, {
//     foreignKey:'id'
// })

// golonganObatRLTigaTitikTujuhBelas.hasMany(rlTigaTitikTujuhBelasDetail, {
//     foreignKey:'id'
// })
// rlTigaTitikTujuhBelasDetail.belongsTo(golonganObatRLTigaTitikTujuhBelas, {
//     foreignKey:'golongan_obat_id'
// })

// ===== Tampilan banyak RS (filter Dinkes/Kemenkes), pola sama dengan RL 3.2 =====
// RL 3.17 tahunan: kolom periode berisi tahun (mis. 2026).

const WHERE_RS_PERIODE_RL317 =
  'WHERE rl_tiga_titik_tujuh_belas_detail.rs_id IN ( ? ) ' +
  'AND rl_tiga_titik_tujuh_belas_detail.periode = ? '

// Daftar kode RS (dari daftarKode) yang punya data pada tahun tsb
export const getRSBerdata = async (daftarKode, tahun) => {
  const rows = await databaseSIRS.query(
    'SELECT DISTINCT rl_tiga_titik_tujuh_belas_detail.rs_id FROM rl_tiga_titik_tujuh_belas_detail ' +
    WHERE_RS_PERIODE_RL317 +
    'ORDER BY rl_tiga_titik_tujuh_belas_detail.rs_id',
    { type: QueryTypes.SELECT, replacements: [daftarKode, tahun] }
  )
  return rows.map((r) => String(r.rs_id))
}

// Baris detail untuk beberapa RS (satu halaman); kolom sama dengan get()
export const getDetailRS = async (daftarKode, tahun) => {
  const sql = 'SELECT ' +
    'rl_tiga_titik_tujuh_belas_detail.id, ' +
    'rl_tiga_titik_tujuh_belas_detail.rs_id, ' +
    'rl_tiga_titik_tujuh_belas_golongan_obat.no as no_golongan_obat, ' +
    'rl_tiga_titik_tujuh_belas_golongan_obat.nama as nama_golongan_obat, ' +
    'rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat, ' +
    'rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat_rs ' +
    'FROM rl_tiga_titik_tujuh_belas_detail ' +
    'INNER JOIN rl_tiga_titik_tujuh_belas_golongan_obat ' +
    'ON rl_tiga_titik_tujuh_belas_golongan_obat.id = rl_tiga_titik_tujuh_belas_detail.golongan_obat_id ' +
    WHERE_RS_PERIODE_RL317 +
    'ORDER BY rl_tiga_titik_tujuh_belas_detail.rs_id, rl_tiga_titik_tujuh_belas_golongan_obat.no'
  return databaseSIRS.query(sql, {
    type: QueryTypes.SELECT,
    replacements: [daftarKode, tahun]
  })
}

// Total seluruh RS terpilih (tidak terpengaruh pagination)
export const getTotalRS = async (daftarKode, tahun) => {
  const rows = await databaseSIRS.query(
    'SELECT ' +
    'COALESCE(SUM(rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat), 0) AS jumlah_item_obat, ' +
    'COALESCE(SUM(rl_tiga_titik_tujuh_belas_detail.jumlah_item_obat_rs), 0) AS jumlah_item_obat_rs ' +
    'FROM rl_tiga_titik_tujuh_belas_detail ' +
    WHERE_RS_PERIODE_RL317,
    { type: QueryTypes.SELECT, replacements: [daftarKode, tahun] }
  )
  const r = rows[0] || {}
  return {
    jumlah_item_obat: Number(r.jumlah_item_obat || 0),
    jumlah_item_obat_rs: Number(r.jumlah_item_obat_rs || 0)
  }
}

// rs_id pemilik satu baris detail (untuk middleware cekAksesData)
export const getRsIdDetailRL317 = async (id) => {
  const rows = await databaseSIRS.query(
    'SELECT rs_id FROM rl_tiga_titik_tujuh_belas_detail WHERE id = ? LIMIT 1',
    { type: QueryTypes.SELECT, replacements: [id] }
  )
  return rows.length ? String(rows[0].rs_id) : null
}
