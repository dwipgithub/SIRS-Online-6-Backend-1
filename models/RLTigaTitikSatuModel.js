import { DataTypes, QueryTypes } from "sequelize"
import { databaseSIRS } from "../config/Database.js"

export const rlTigaTitikDuaHeader = databaseSIRS.define('rl_tiga_titik_dua',
    {
        rs_id: {
            type: DataTypes.STRING
        },
        periode: {
            type: DataTypes.DATE
        },
        user_id: {
            type: DataTypes.INTEGER
        },
    }
)

export const rlTigaTitikDuaDetail = databaseSIRS.define('rl_tiga_titik_dua_detail', {
    rl_tiga_titik_dua_id: {
        type: DataTypes.INTEGER
    },
    rs_id: {
        type: DataTypes.STRING
    },
    periode: {
        type: DataTypes.DATE
    },
    rl_tiga_titik_dua_jenis_pelayanan_id: {
        type: DataTypes.INTEGER
    },
    pasien_awal_bulan: {
        type: DataTypes.INTEGER
    },
    pasien_masuk: {
        type: DataTypes.INTEGER
    },
    pasien_keluar_hidup: {
        type: DataTypes.INTEGER
    },
    pasien_keluar_mati_kurang_dari_48_jam: {
        type: DataTypes.INTEGER
    },
    pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam: {
        type: DataTypes.INTEGER
    },
    jumlah_lama_dirawat: {
        type: DataTypes.INTEGER
    },
    rincian_hari_perawatan_kelas_VVIP: {
        type: DataTypes.INTEGER
    },
    rincian_hari_perawatan_kelas_VIP: {
        type: DataTypes.INTEGER
    },
    rincian_hari_perawatan_kelas_1: {
        type: DataTypes.INTEGER
    },
    rincian_hari_perawatan_kelas_2: {
        type: DataTypes.INTEGER
    },
    rincian_hari_perawatan_kelas_3: {
        type: DataTypes.INTEGER
    },
    rincian_hari_perawatan_kelas_khusus: {
        type: DataTypes.INTEGER
    },
    jumlah_alokasi_tempat_tidur_awal_bulan: {
        type: DataTypes.INTEGER
    },
    user_id: {
        type: DataTypes.INTEGER
    }
})

export const get = (req, callback) => {
    const sqlSelect = ' SELECT ' +
        'sirs_6_2.rl_tiga_titik_dua_detail.rs_id,' +
        'db_fasyankes.`data`.RUMAH_SAKIT,' +
        'kab_kota.nama,' +
        'rl_tiga_titik_dua_detail.periode, ' +
        'rl_tiga_titik_dua_kelompok_jenis_pelayanan.nama AS nama_kelompok_jenis_pelayanan, ' +
        'SUM(' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_VVIP + ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_VIP +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_1 +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_2 +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_3 +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_khusus) ' +
        ' /  ' +
        '( SUM( rl_tiga_titik_dua_detail.jumlah_alokasi_tempat_tidur_awal_bulan ) * DAY(LAST_DAY(periode)) ) ' +
        '* 100 AS BOR, ' +
        'SUM(rl_tiga_titik_dua_detail.jumlah_lama_dirawat ) / ' +
        'SUM(' +
        'rl_tiga_titik_dua_detail.pasien_keluar_hidup + ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam +'+
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam'+
        ') AS ALOS, ' +
        'SUM(' +
        'rl_tiga_titik_dua_detail.pasien_keluar_hidup + ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + '+
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam'+
        ') /  ' +
        'SUM( rl_tiga_titik_dua_detail.jumlah_alokasi_tempat_tidur_awal_bulan ) AS BTO, ' +
        '(((SUM( rl_tiga_titik_dua_detail.jumlah_alokasi_tempat_tidur_awal_bulan ) * DAY(LAST_DAY(periode))) -  ' +
        'SUM( ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_VVIP + ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_VIP +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_1 +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_2 +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_3 +  ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_khusus)) / ' +
        'SUM(' +
        'rl_tiga_titik_dua_detail.pasien_keluar_hidup + ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_kurang_dari_48_jam + ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam' +
        ')) TOI, ' +
        'SUM(rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + '+
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam '+
        ') /  ' +
        '(SUM(' +
        'rl_tiga_titik_dua_detail.pasien_keluar_hidup + ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + '+
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam '+
        ')) * 1000 AS NDR, ' +
        'SUM(' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + '+
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam '+
        ') / ' +
        'SUM(' +
        'rl_tiga_titik_dua_detail.pasien_keluar_hidup + ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_kurang_dari_48_jam +  ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + '+
        'rl_tiga_titik_dua_detail.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam '+
        ') * 1000 AS GDR '

    const sqlFrom = 'FROM ' +
        'rl_tiga_titik_dua_detail ' +
        'INNER JOIN rl_tiga_titik_dua_jenis_pelayanan ' +
        'ON rl_tiga_titik_dua_jenis_pelayanan.id = rl_tiga_titik_dua_detail.rl_tiga_titik_dua_jenis_pelayanan_id ' +
        'INNER JOIN rl_tiga_titik_dua_kelompok_jenis_pelayanan ' +
        'ON rl_tiga_titik_dua_kelompok_jenis_pelayanan.id = rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id ' +
        'INNER JOIN db_fasyankes.`data` ON rl_tiga_titik_dua_detail.rs_id = db_fasyankes.`data`.Propinsi ' +
    	'INNER JOIN kab_kota ON db_fasyankes.`data`.kab_kota_id = kab_kota.id '

    const sqlWhere = 'WHERE '

    const sqlGroup = 'GROUP BY rl_tiga_titik_dua_detail.rs_id, rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id, rl_tiga_titik_dua_detail.periode '

    const sqlOrder = 'ORDER BY rl_tiga_titik_dua_detail.rs_id'



    const filter = []
    const sqlFilterValue = []

    const provId = req.query.provId || null
    const KabKotId = req.query.KabKotId || null
    const rsId = req.query.rsId || null
    const periode = req.query.periode || null

    if (provId != null) {
        filter.push("db_fasyankes.`data`.provinsi_id IN ( ? ) ")
        sqlFilterValue.push(req.query.provId.split(';'))
    }

    if (KabKotId != null) {
        filter.push("db_fasyankes.`data`.kab_kota_id IN ( ? ) ")
        sqlFilterValue.push(req.query.KabKotId.split(';'))
    }

    if (rsId != null) {
        filter.push("rl_tiga_titik_dua_detail.rs_id IN ( ? ) ")
        sqlFilterValue.push(req.query.rsId.split(';'))
    }

    if (periode != null) {
        const customDate = new Date(periode)
        filter.push("YEAR(rl_tiga_titik_dua_detail.periode) = ? AND MONTH(rl_tiga_titik_dua_detail.periode) = ? ")
        sqlFilterValue.push(customDate.getFullYear())
        sqlFilterValue.push(customDate.getMonth() + 1)
    }

    let sqlFilter = ''
    filter.forEach((value, index) => {
        if (index == 0) {
            sqlFilter = sqlWhere.concat(value)
        } else if (index > 0) {
            sqlFilter = sqlFilter.concat(' AND ').concat(value)
        }
    })

    const sql = sqlSelect.concat(sqlFrom).concat(sqlFilter).concat(sqlGroup).concat(sqlOrder)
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
        'rl_tiga_titik_dua_detail.id, ' +
        'rl_tiga_titik_dua_detail.rs_id, ' +
        'rl_tiga_titik_dua_jenis_pelayanan.nama as nama_jenis_pelayanan, ' +
        'rl_tiga_titik_dua_detail.pasien_awal_bulan, ' +
        'rl_tiga_titik_dua_detail.pasien_masuk, ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_hidup, ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_kurang_dari_48_jam, ' +
        'rl_tiga_titik_dua_detail.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam, ' +
        'rl_tiga_titik_dua_detail.jumlah_lama_dirawat, ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_VVIP, ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_VIP, ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_1, ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_2, ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_3, ' +
        'rl_tiga_titik_dua_detail.rincian_hari_perawatan_kelas_khusus, ' +
        'rl_tiga_titik_dua_detail.jumlah_alokasi_tempat_tidur_awal_bulan, ' +
        'rl_tiga_titik_dua_kelompok_jenis_pelayanan.nama as kelompok_jenis_pelayanan_nama ' +
        'FROM ' +
        'rl_tiga_titik_dua_detail ' +
        'INNER JOIN rl_tiga_titik_dua_jenis_pelayanan ' +
        'ON rl_tiga_titik_dua_jenis_pelayanan.id = rl_tiga_titik_dua_detail.rl_tiga_titik_dua_jenis_pelayanan_id ' +
        'INNER JOIN rl_tiga_titik_dua_kelompok_jenis_pelayanan ' +
        'ON rl_tiga_titik_dua_kelompok_jenis_pelayanan.id = rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id ' +
        'WHERE ' +
        'rl_tiga_titik_dua_detail.id = ? '

    const sqlFilterValue = [id]
    databaseSIRS.query(sql, {
        type: QueryTypes.SELECT,
        replacements: sqlFilterValue
    })
        .then(
            (res) => {
                callback(null, res)
            }, (error) => {
                throw error
            }
        )
        .catch((error) => {
            console.error(error)
        }
        )
}
// ===== Tampilan multi-RS (filter Dinkes/Kemenkes) =====
// RL 3.1 tidak punya tabel sendiri: indikator (BOR, ALOS, BTO, TOI, NDR, GDR)
// dihitung dari data RL 3.2 (rl_tiga_titik_dua_detail), dikelompokkan per RS
// per kelompok jenis pelayanan per periode. Rumus sama dengan fungsi `get` di
// atas (nilai NULL tetap diperlakukan sama: baris dengan kolom NULL tidak ikut
// dijumlah).

// Rentang tanggal satu bulan [awal, akhir) dari periode "YYYY-M"
const rentangPeriode = (periode) => {
    const [tahun, bulan] = String(periode).split('-').map(Number)
    const pad = (n) => String(n).padStart(2, '0')
    const awal = `${tahun}-${pad(bulan)}-01`
    const akhir = bulan === 12 ? `${tahun + 1}-01-01` : `${tahun}-${pad(bulan + 1)}-01`
    return [awal, akhir]
}

const D = 'rl_tiga_titik_dua_detail'
// Jumlah pasien keluar (hidup + mati)
const KELUAR = `${D}.pasien_keluar_hidup + ` +
    `${D}.pasien_keluar_mati_kurang_dari_48_jam + ` +
    `${D}.pasien_wanita_keluar_mati_kurang_dari_48_jam + ` +
    `${D}.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + ` +
    `${D}.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam`
// Jumlah hari perawatan semua kelas
const HARI_RAWAT = `${D}.rincian_hari_perawatan_kelas_VVIP + ` +
    `${D}.rincian_hari_perawatan_kelas_VIP + ` +
    `${D}.rincian_hari_perawatan_kelas_1 + ` +
    `${D}.rincian_hari_perawatan_kelas_2 + ` +
    `${D}.rincian_hari_perawatan_kelas_3 + ` +
    `${D}.rincian_hari_perawatan_kelas_khusus`
const MATI_48 = `${D}.pasien_keluar_mati_lebih_dari_atau_sama_dengan_48_jam + ` +
    `${D}.pasien_wanita_keluar_mati_lebih_dari_atau_sama_dengan_48_jam`
const MATI_SEMUA = `${D}.pasien_keluar_mati_kurang_dari_48_jam + ` +
    `${D}.pasien_wanita_keluar_mati_kurang_dari_48_jam + ` + MATI_48
const TT = `${D}.jumlah_alokasi_tempat_tidur_awal_bulan`
const HARI_BULAN = `DAY(LAST_DAY(${D}.periode))`

const FROM_RL31 = `FROM ${D} ` +
    'INNER JOIN rl_tiga_titik_dua_jenis_pelayanan ' +
    `ON rl_tiga_titik_dua_jenis_pelayanan.id = ${D}.rl_tiga_titik_dua_jenis_pelayanan_id ` +
    'INNER JOIN rl_tiga_titik_dua_kelompok_jenis_pelayanan ' +
    'ON rl_tiga_titik_dua_kelompok_jenis_pelayanan.id = rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id ' +
    `WHERE ${D}.rs_id IN ( ? ) AND ${D}.periode >= ? AND ${D}.periode < ? `

// Kode RS (dari daftarKode) yang punya data RL 3.2 pada periode tsb
export const getRSBerdataRL31 = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriode(periode)
    const rows = await databaseSIRS.query(
        `SELECT DISTINCT ${D}.rs_id ` + FROM_RL31 + `ORDER BY ${D}.rs_id`,
        { type: QueryTypes.SELECT, replacements: [daftarKode, awal, akhir] }
    )
    return rows.map((r) => String(r.rs_id))
}

// Indikator per RS per kelompok jenis pelayanan untuk beberapa RS (satu halaman)
export const getIndikatorRS = async (daftarKode, periode) => {
    const [awal, akhir] = rentangPeriode(periode)
    const sql = 'SELECT ' +
        `${D}.rs_id, ` +
        `${D}.periode, ` +
        'rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id AS kelompok_jenis_pelayanan_id, ' +
        'rl_tiga_titik_dua_kelompok_jenis_pelayanan.nama AS nama_kelompok_jenis_pelayanan, ' +
        `SUM(${HARI_RAWAT}) / (SUM(${TT}) * ${HARI_BULAN}) * 100 AS BOR, ` +
        `SUM(${D}.jumlah_lama_dirawat) / SUM(${KELUAR}) AS ALOS, ` +
        `SUM(${KELUAR}) / SUM(${TT}) AS BTO, ` +
        `((SUM(${TT}) * ${HARI_BULAN}) - SUM(${HARI_RAWAT})) / SUM(${KELUAR}) AS TOI, ` +
        `SUM(${MATI_48}) / SUM(${KELUAR}) * 1000 AS NDR, ` +
        `SUM(${MATI_SEMUA}) / SUM(${KELUAR}) * 1000 AS GDR ` +
        FROM_RL31 +
        `GROUP BY ${D}.rs_id, rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id, ` +
        'rl_tiga_titik_dua_kelompok_jenis_pelayanan.nama, ' +
        `${D}.periode ` +
        `ORDER BY ${D}.rs_id, rl_tiga_titik_dua_jenis_pelayanan.rl_tiga_titik_dua_kelompok_jenis_pelayanan_id, ${D}.periode`
    return databaseSIRS.query(sql, {
        type: QueryTypes.SELECT,
        replacements: [daftarKode, awal, akhir]
    })
}
