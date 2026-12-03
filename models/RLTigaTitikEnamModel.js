import { DataTypes, QueryTypes } from "sequelize"
import { databaseSIRS } from "../config/Database.js"

export const rlTigaTitikEnamHeader = databaseSIRS.define('rl_tiga_titik_enam', 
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

export const rlTigaTitikEnamDetail = databaseSIRS.define('rl_tiga_titik_enam_detail',{
    rs_id: {
        type: DataTypes.STRING
    },
    tahun: {
        type: DataTypes.DATE
    },
    rl_tiga_titik_enam_id: {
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

export const jenisKegiatan = databaseSIRS.define('jenis_kegiatan_rl_tiga_titik_enam', 
    {
        nama: {
            type: DataTypes.STRING
        },
        no: {
            type: DataTypes.INTEGER
        }
    }
)

export const jenisGroupKegiatanHeader = databaseSIRS.define('group_jenis_kegiatan_header_rl_tiga_titik_enam', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true
    },
    nama:{
        type: DataTypes.STRING
    },
    no:{
        type: DataTypes.STRING
    }
    
})


rlTigaTitikEnamHeader.hasMany(rlTigaTitikEnamDetail, {
    foreignKey:'rl_tiga_titik_enam_id'
})
rlTigaTitikEnamDetail.belongsTo(rlTigaTitikEnamHeader, {
    foreignKey:'id'
})

jenisKegiatan.hasMany(rlTigaTitikEnamDetail, {
    foreignKey:'id'
})
rlTigaTitikEnamDetail.belongsTo(jenisKegiatan, {
    foreignKey:'jenis_kegiatan_id'
})

jenisGroupKegiatanHeader.hasMany(jenisKegiatan, {foreignKey: 'id'})
jenisKegiatan.belongsTo(jenisGroupKegiatanHeader, {foreignKey: 'group_jenis_kegiatan_id'})

// ===================================================================
// Query untuk tampilan multi-RS dengan pagination per RS (pola RL 3.2;
// dipakai getDataRLTigaTitikEnam; akses wilayah sudah dicek middleware)
// ===================================================================

// Kolom angka pada rl_tiga_titik_enam_detail
export const KOLOM_ANGKA_RL36 = [
    'rmRumahSakit', 'rmBidan', 'rmPuskesmas', 'rmFaskesLainnya',
    'rmHidup', 'rmMati', 'rmTotal',
    'rnmHidup', 'rnmMati', 'rnmTotal',
    'nrHidup', 'nrMati', 'nrTotal',
    'dirujuk'
]

// Periode bulan ("2026-1", "2026-01", "2026-1-01") -> ['2026-01-01', '2026-02-01']
// Rentang [awal, akhir) agar index unik (rs_id, tahun, ...) bisa dipakai
export const rentangPeriodeRL36 = (periode) => {
    const [tahun, bulan] = String(periode).split('-').map(Number)
    const pad = (n) => String(n).padStart(2, '0')
    const awal = `${tahun}-${pad(bulan)}-01`
    const akhir = bulan === 12 ? `${tahun + 1}-01-01` : `${tahun}-${pad(bulan + 1)}-01`
    return [awal, akhir]
}

const WHERE_RS_PERIODE_RL36 =
    'WHERE rl_tiga_titik_enam_detail.rs_id IN ( ? ) ' +
    'AND rl_tiga_titik_enam_detail.tahun >= ? AND rl_tiga_titik_enam_detail.tahun < ? '

// Daftar kode RS (dari daftarKode) yang punya data pada periode tsb
export const getRSBerdataRL36 = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriodeRL36(periode)
    const rows = await databaseSIRS.query(
        'SELECT DISTINCT rl_tiga_titik_enam_detail.rs_id FROM rl_tiga_titik_enam_detail ' +
        WHERE_RS_PERIODE_RL36 +
        'ORDER BY rl_tiga_titik_enam_detail.rs_id',
        { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
    )
    return rows.map((r) => String(r.rs_id))
}

// Baris detail untuk beberapa RS (satu halaman). Bentuk hasil dibuat sama
// dengan hasil findAll + include sebelumnya (objek jenis kegiatan & grup
// bersarang) agar pengelompokan di frontend tetap sama.
export const getDetailRSRL36 = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriodeRL36(periode)
    const sql = 'SELECT ' +
        'rl_tiga_titik_enam_detail.id, ' +
        'rl_tiga_titik_enam_detail.rs_id, ' +
        "DATE_FORMAT(rl_tiga_titik_enam_detail.tahun, '%Y-%m-%d') AS tahun, " +
        'rl_tiga_titik_enam_detail.rl_tiga_titik_enam_id, ' +
        'rl_tiga_titik_enam_detail.jenis_kegiatan_id, ' +
        KOLOM_ANGKA_RL36.map((k) => `rl_tiga_titik_enam_detail.${k}`).join(', ') + ', ' +
        'jk.id AS jk_id, jk.no AS jk_no, jk.nama AS jk_nama, jk.group_jenis_kegiatan_id AS jk_group_id, ' +
        'gh.id AS gh_id, gh.no AS gh_no, gh.nama AS gh_nama ' +
        'FROM rl_tiga_titik_enam_detail ' +
        'LEFT JOIN jenis_kegiatan_rl_tiga_titik_enam jk ON jk.id = rl_tiga_titik_enam_detail.jenis_kegiatan_id ' +
        'LEFT JOIN group_jenis_kegiatan_header_rl_tiga_titik_enam gh ON gh.id = jk.group_jenis_kegiatan_id ' +
        WHERE_RS_PERIODE_RL36 +
        'ORDER BY rl_tiga_titik_enam_detail.rs_id, rl_tiga_titik_enam_detail.jenis_kegiatan_id'
    const rows = await databaseSIRS.query(sql, {
        type: QueryTypes.SELECT,
        replacements: [daftarKode, awal, akhir]
    })
    return rows.map((r) => {
        const baris = {
            id: r.id,
            rs_id: String(r.rs_id),
            tahun: r.tahun,
            rl_tiga_titik_enam_id: r.rl_tiga_titik_enam_id,
            jenis_kegiatan_id: r.jenis_kegiatan_id
        }
        KOLOM_ANGKA_RL36.forEach((k) => { baris[k] = r[k] })
        baris.jenis_kegiatan_rl_tiga_titik_enam = r.jk_id == null ? null : {
            id: r.jk_id,
            no: r.jk_no,
            nama: r.jk_nama,
            group_jenis_kegiatan_id: r.jk_group_id,
            group_jenis_kegiatan_header_rl_tiga_titik_enam: r.gh_id == null ? null : {
                id: r.gh_id,
                no: r.gh_no,
                nama: r.gh_nama
            }
        }
        return baris
    })
}

// Total seluruh RS terpilih per kolom angka (tidak terpengaruh pagination)
export const getTotalRSRL36 = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriodeRL36(periode)
    const rows = await databaseSIRS.query(
        'SELECT ' +
        KOLOM_ANGKA_RL36.map((k) => `COALESCE(SUM(rl_tiga_titik_enam_detail.${k}), 0) AS ${k}`).join(', ') + ' ' +
        'FROM rl_tiga_titik_enam_detail ' +
        WHERE_RS_PERIODE_RL36,
        { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
    )
    const total = {}
    KOLOM_ANGKA_RL36.forEach((k) => { total[k] = Number(rows[0] ? rows[0][k] : 0) })
    return total
}

// rs_id pemilik satu baris detail (untuk cek akses endpoint ber-:id)
export const getRsIdDetailRL36 = async (id) => {
    const rows = await databaseSIRS.query(
        'SELECT rs_id FROM rl_tiga_titik_enam_detail WHERE id = ? LIMIT 1',
        { type: QueryTypes.SELECT, replacements: [id] }
    )
    return rows.length ? String(rows[0].rs_id) : null
}
