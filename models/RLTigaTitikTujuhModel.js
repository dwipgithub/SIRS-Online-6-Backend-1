import { DataTypes, QueryTypes } from "sequelize"
import { databaseSIRS } from "../config/Database.js"
import {
    groupJenisKegiatan,
    groupJenisKegiatanHeader,
    jenisKegiatan,
  } from "./JenisKegiatanRLTigaTitikTujuhModel.js";

export const rlTigaTitikTujuh = databaseSIRS.define('rl_tiga_titik_tujuh', 
    {
        rs_id: {
            type: DataTypes.STRING
        },
        tahun: {
            type: DataTypes.DATE
        },
        user_id: {
            type: DataTypes.INTEGER
        },
    }
)

export const rlTigaTitikTujuhDetail = databaseSIRS.define('rl_tiga_titik_tujuh_detail',{
    rs_id: {
        type: DataTypes.STRING
    },
    tahun: {
        type: DataTypes.DATE
    },
    rl_tiga_titik_tujuh_id: {
        type: DataTypes.INTEGER
    },
    jenis_kegiatan_id: {
        type: DataTypes.INTEGER
    },
    rmRumahSakit: {
        type: DataTypes.INTEGER
    },
    rmBidan: {
        type: DataTypes.INTEGER
    },
    rmPuskesmas: {
        type: DataTypes.INTEGER
    },
    rmFaskesLainnya: {
        type: DataTypes.INTEGER
    },
    rmHidup: {
        type: DataTypes.INTEGER
    },
    rmMati: {
        type: DataTypes.INTEGER
    },
    rmTotal: {
        type: DataTypes.INTEGER
    },
    rnmHidup: {
        type: DataTypes.INTEGER
    },
    rnmMati: {
        type: DataTypes.INTEGER
    },
    rnmTotal: {
        type: DataTypes.INTEGER
    },
    nrHidup: {
        type: DataTypes.INTEGER
    },
    nrMati: {
        type: DataTypes.INTEGER
    },
    nrTotal: {
        type: DataTypes.INTEGER
    },
    dirujuk: {
        type: DataTypes.INTEGER
    },
    user_id: {
        type: DataTypes.INTEGER
    }
})

// export const jenisKegiatan = databaseSIRS.define('jenis_kegiatan', 
//     {
//         id:{
//         type: DataTypes.INTEGER,
//         primaryKey: true
//     },
//     group_jenis_kegiatan_id: {
//         type: DataTypes.INTEGER,
//     },
//         nama: {
//             type: DataTypes.STRING
//         },
//         no: {
//             type: DataTypes.NUMBER
//         },
//     }
// )

// export const jenisGroupKegiatanHeader = databaseSIRS.define('group_jenis_kegiatan_header', {
//     id: {
//         type: DataTypes.INTEGER,
//         primaryKey: true
//     },
//     nama:{
//         type: DataTypes.STRING
//     },
//     no:{
//         type: DataTypes.STRING
//     }
    
// })



rlTigaTitikTujuh.hasMany(rlTigaTitikTujuhDetail, {
    foreignKey: "rl_tiga_titik_tujuh_id",
  });
  
  rlTigaTitikTujuhDetail.belongsTo(rlTigaTitikTujuh, {
    foreignKey: "id",
  });
  
  jenisKegiatan.hasMany(rlTigaTitikTujuhDetail, {
    foreignKey: "id",
  });
  
  rlTigaTitikTujuhDetail.belongsTo(jenisKegiatan, {
    foreignKey: "jenis_kegiatan_id",
  });
  
  groupJenisKegiatan.hasMany(jenisKegiatan, {
    foreignKey: "id",
  });
  
  jenisKegiatan.belongsTo(groupJenisKegiatan, {
    foreignKey: "group_jenis_kegiatan_id",
  });
  
  groupJenisKegiatanHeader.hasMany(groupJenisKegiatan, {
    foreignKey: "id",
  });
  
  groupJenisKegiatan.belongsTo(groupJenisKegiatanHeader, {
    foreignKey: "group_jenis_kegiatan_header_id",
  });

// ===================================================================
// Query untuk tampilan multi-RS dengan pagination per RS
// (dipakai getDataRLTigaTitikTujuh; akses wilayah sudah dicek middleware).
// Pola sama dengan models/RLTigaTitikDuaModel.js.
// ===================================================================

// Kolom angka RL 3.7
export const KOLOM_ANGKA_RL37 = [
    'rmRumahSakit', 'rmBidan', 'rmPuskesmas', 'rmFaskesLainnya',
    'rmHidup', 'rmMati', 'rmTotal',
    'rnmHidup', 'rnmMati', 'rnmTotal',
    'nrHidup', 'nrMati', 'nrTotal',
    'dirujuk'
]

// Periode bulan ("2026-1", "2026-01", "2026-1-01") -> ['2026-01-01', '2026-02-01']
// (rentang [awal, akhir) agar index pada kolom tahun bisa dipakai)
export const rentangPeriodeRL37 = (periode) => {
    const [tahun, bulan] = String(periode).split('-').map(Number)
    const pad = (n) => String(n).padStart(2, '0')
    const awal = `${tahun}-${pad(bulan)}-01`
    const akhir = bulan === 12 ? `${tahun + 1}-01-01` : `${tahun}-${pad(bulan + 1)}-01`
    return [awal, akhir]
}

const WHERE_RS_PERIODE_RL37 =
    'WHERE rl_tiga_titik_tujuh_detail.rs_id IN ( ? ) ' +
    'AND rl_tiga_titik_tujuh_detail.tahun >= ? AND rl_tiga_titik_tujuh_detail.tahun < ? '

// Daftar kode RS (dari daftarKode) yang punya data pada periode tsb
export const getRSBerdataRL37 = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriodeRL37(periode)
    const rows = await databaseSIRS.query(
        'SELECT DISTINCT rl_tiga_titik_tujuh_detail.rs_id FROM rl_tiga_titik_tujuh_detail ' +
        WHERE_RS_PERIODE_RL37 +
        'ORDER BY rl_tiga_titik_tujuh_detail.rs_id',
        { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
    )
    return rows.map((r) => String(r.rs_id))
}

// Baris detail untuk beberapa RS (satu halaman). Bentuk hasil dibuat sama
// dengan hasil findAll + include sebelumnya (objek jenis kegiatan bersarang)
// agar pengolahan grup/sub grup di frontend tidak berubah.
export const getDetailRSRL37 = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriodeRL37(periode)
    const sql = 'SELECT ' +
        'rl_tiga_titik_tujuh_detail.id, ' +
        'rl_tiga_titik_tujuh_detail.rs_id, ' +
        'rl_tiga_titik_tujuh_detail.rl_tiga_titik_tujuh_id, ' +
        KOLOM_ANGKA_RL37.map((k) => `rl_tiga_titik_tujuh_detail.${k}`).join(', ') + ', ' +
        'jk.id AS jk_id, jk.no AS jk_no, jk.nama AS jk_nama, ' +
        'gjk.id AS gjk_id, gjk.no AS gjk_no, gjk.nama AS gjk_nama, ' +
        'gh.id AS gh_id, gh.no AS gh_no, gh.nama AS gh_nama ' +
        'FROM rl_tiga_titik_tujuh_detail ' +
        'LEFT JOIN jenis_kegiatan_rl_tiga_titik_tujuh jk ON jk.id = rl_tiga_titik_tujuh_detail.jenis_kegiatan_id ' +
        'LEFT JOIN group_jenis_kegiatan_rl_tiga_titik_tujuh gjk ON gjk.id = jk.group_jenis_kegiatan_id ' +
        'LEFT JOIN group_jenis_kegiatan_header_rl_tiga_titik_tujuh gh ON gh.id = gjk.group_jenis_kegiatan_header_id ' +
        WHERE_RS_PERIODE_RL37 +
        'ORDER BY rl_tiga_titik_tujuh_detail.rs_id, jk.id'
    const rows = await databaseSIRS.query(sql, {
        type: QueryTypes.SELECT,
        replacements: [daftarKode, awal, akhir]
    })
    return rows.map((r) => {
        const baris = {
            id: r.id,
            rs_id: String(r.rs_id),
            rl_tiga_titik_tujuh_id: r.rl_tiga_titik_tujuh_id
        }
        KOLOM_ANGKA_RL37.forEach((k) => { baris[k] = r[k] })
        baris.jenis_kegiatan_rl_tiga_titik_tujuh = r.jk_id == null ? null : {
            id: r.jk_id,
            no: r.jk_no,
            nama: r.jk_nama,
            group_jenis_kegiatan_rl_tiga_titik_tujuh: r.gjk_id == null ? null : {
                id: r.gjk_id,
                no: r.gjk_no,
                nama: r.gjk_nama,
                group_jenis_kegiatan_header_rl_tiga_titik_tujuh: r.gh_id == null ? null : {
                    id: r.gh_id,
                    no: r.gh_no,
                    nama: r.gh_nama
                }
            }
        }
        return baris
    })
}

// rs_id pemilik satu baris detail (untuk cek akses endpoint ber-:id)
export const getRsIdDetailRL37 = async (id) => {
    const rows = await databaseSIRS.query(
        'SELECT rs_id FROM rl_tiga_titik_tujuh_detail WHERE id = ? LIMIT 1',
        { type: QueryTypes.SELECT, replacements: [id] }
    )
    return rows.length ? String(rows[0].rs_id) : null
}
