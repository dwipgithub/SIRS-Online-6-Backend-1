import { QueryTypes } from "sequelize"
import { databaseSIRS } from "../config/Database.js"
import { get } from '../models/AbsensiModel.js'
import Joi from 'joi'
import joiDate from "@joi/date"
import { PERAN, peranDari } from "../config/peran.js";
import {
  ambilInfoRS,
  daftarRSWilayah,
  daftarRSAktif,
} from "../services/WilayahRSService.js";

export const getAbsensi = (req, res) => {
    const joi = Joi.extend(joiDate) 

    const schema = joi.object({
        provinsiId: joi.string().required(),
        kabKotaId: joi.string(),
        namaRS: joi.string()
    })

    const { error, value } =  schema.validate(req.query)

    if (error) {
        res.status(400).send({
            status: false,
            message: error.details[0].message
        })
        return
    }

    get(req, (err, results) => {
        const message = results.length ? 'data found' : 'data not found'
        res.status(200).send({
            status: true,
            message: message,
            data: results
        })
    })
}

// Model get() memakai callback; dibungkus Promise
const ambilAbsensi = (req) =>
  new Promise((resolve, reject) =>
    get(req, (err, rows) => (err ? reject(err) : resolve(rows || [])))
  );

/**
 * Daftar RS yang boleh dilihat user, sesuai peran:
 *   RS              -> hanya RS sendiri (kode dari token), parameter wilayah diabaikan
 *   Dinkes Provinsi -> RS di provinsinya (kab/kota opsional, harus di provinsinya)
 *   Dinkes Kab/Kota -> RS di kab/kotanya
 *   Kemenkes        -> wilayah sesuai parameter
 * @returns {Promise<{rs?: object[], error?: [number, string]}>}
 */
const rsSesuaiPeran = async (user, { provinsiId, kabKotaId } = {}) => {
  const peran = peranDari(user);
  const satKer = String(user.satKerId);

  if (peran === PERAN.RS) {
    const info = (await ambilInfoRS([satKer])).get(satKer);
    return { rs: [info || { kode: satKer, nama: null }] };
  }
  if (peran === PERAN.DINKES_PROVINSI) {
    const daftar = await daftarRSWilayah(
      kabKotaId ? { kabKotaId } : { provinsiId: satKer }
    );
    return { rs: daftar.filter((r) => String(r.provinsi_id) === satKer) };
  }
  if (peran === PERAN.DINKES_KABKOTA) {
    return { rs: await daftarRSWilayah({ kabKotaId: satKer }) };
  }
  if (peran === PERAN.KEMENKES) {
    if (!provinsiId && !kabKotaId) return { error: [400, "Pilih provinsi terlebih dahulu"] };
    return { rs: await daftarRSWilayah(kabKotaId ? { kabKotaId } : { provinsiId }) };
  }
  return { error: [403, "Akses ditolak: peran pengguna tidak dikenal"] };
};

// GET /apisirs6v2/absensi?provinsiId=..&kabKotaId=..&nama=..&tahun=2026
// Status pengisian RL per RS per tahun (halaman Absensi). Daftar RS dibatasi
// sesuai peran user (lihat rsSesuaiPeran), bukan hanya dari parameter.
export const getAbsensiNew = async (req, res) => {
  const joi = Joi.extend(joiDate);

  const schema = joi.object({
    provinsiId: joi.string().allow("").optional(),
    kabKotaId: joi.string().allow("").optional(),
    nama: joi.string().allow("").optional(),
    namaRs: joi.string().allow("").optional(), // nama parameter dari halaman Absensi
    tahun: joi.string().required(),
  });

  const { error, value } = schema.validate(req.query);

  if (error) {
    res.status(400).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  try {
    const hasil = await rsSesuaiPeran(req.user, {
      provinsiId: value.provinsiId || undefined,
      kabKotaId: value.kabKotaId || undefined,
    });
    if (hasil.error) {
      return res.status(hasil.error[0]).send({ status: false, message: hasil.error[1] });
    }

    const kata = String(value.nama || value.namaRs || "").trim().toLowerCase();
    const rsList = kata
      ? hasil.rs.filter((r) => String(r.nama || "").toLowerCase().includes(kata))
      : hasil.rs;

    if (rsList.length === 0) {
      return res.status(200).send({
        status: true,
        message: "data not found",
        data: [],
      });
    }

    const peta = new Map(rsList.map((r) => [String(r.kode), r]));
    const rows = await ambilAbsensi({
      query: { rsId: [...peta.keys()].join(";"), tahun: value.tahun },
    });

    const data = rows.map((result) => {
      const rs = peta.get(String(result.rs_id));
      return {
        nama_rs: rs && rs.nama ? rs.nama : result.nama_rs,
        provinsi_nama: rs ? rs.provinsi_nama : null,
        kab_kota: rs && rs.kab_kota_nama ? rs.kab_kota_nama : result.kab_kota,
        ...result,
      };
    });

    res.status(200).send({
      status: true,
      message: data.length ? "data found" : "data not found",
      data: data,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({
      status: false,
      message: "Gagal mengambil data absensi",
    });
  }
};

// Kolom tabel absensi: RL bulanan = rl_<kode>_bulan_<1..12>, RL tahunan = rl_<kode>
const RL_BULANAN = ["31", "32", "33", "34", "35", "36", "37", "38", "39", "310",
  "312", "314", "41", "42", "43", "51", "52", "53"];
const RL_TAHUNAN = ["311", "313", "315", "316", "317", "318", "319"];

// GET /apisirs6v2/absensi/status?periode=2026-10&tahun=2026
// Status pelaporan untuk Beranda.
//   periode : bulan untuk RL bulanan, tahun : tahun untuk RL tahunan
//   RS      -> { mode: "rs", bulanan: [{ rl, sudah: true|false }], tahunan: [...] }
//   lainnya -> { mode: "wilayah", totalRS, bulanan: [{ rl, sudah: <jumlah RS> }], tahunan: [...] }
export const getStatusPelaporan = async (req, res) => {
  const joi = Joi.extend(joiDate);
  const { error, value } = joi.object({
    periode: joi.string().pattern(/^\d{4}-(0?[1-9]|1[0-2])$/).required(),
    tahun: joi.string().pattern(/^\d{4}$/).required(),
  }).validate(req.query);
  if (error) {
    return res.status(400).send({ status: false, message: error.details[0].message });
  }

  const [tahunBulanan, bulan] = value.periode.split("-").map(Number);
  // nama kolom dari daftar tetap di atas (bukan dari input pengguna)
  const kolomBulanan = RL_BULANAN.map((rl) => `rl_${rl}_bulan_${bulan}`);
  const kolomTahunan = RL_TAHUNAN.map((rl) => `rl_${rl}`);

  try {
    const peran = peranDari(req.user);
    let kode;
    if (peran === PERAN.RS) {
      kode = [String(req.user.satKerId)];
    } else if (peran === PERAN.KEMENKES) {
      kode = (await daftarRSAktif({})).map((r) => r.kode);
    } else {
      const hasil = await rsSesuaiPeran(req.user);
      if (hasil.error) {
        return res.status(hasil.error[0]).send({ status: false, message: hasil.error[1] });
      }
      kode = hasil.rs.filter((r) => r.aktif !== false).map((r) => String(r.kode));
    }

    const jumlahkan = async (kolom, tahun) => {
      if (kode.length === 0) return {};
      const rows = await databaseSIRS.query(
        "SELECT " +
          kolom.map((k) => `COALESCE(SUM(CASE WHEN ${k} > 0 THEN 1 ELSE 0 END), 0) AS ${k}`).join(", ") +
          " FROM absensi WHERE rs_id IN (?) AND tahun = ?",
        { type: QueryTypes.SELECT, replacements: [kode, String(tahun)] }
      );
      return rows[0] || {};
    };

    const [bul, tah] = await Promise.all([
      jumlahkan(kolomBulanan, tahunBulanan),
      jumlahkan(kolomTahunan, value.tahun),
    ]);

    const susun = (daftarRL, kolom, nilai) =>
      daftarRL.map((rl, i) => {
        const n = Number(nilai[kolom[i]] || 0);
        return { rl, sudah: peran === PERAN.RS ? n > 0 : n };
      });

    res.status(200).send({
      status: true,
      data: {
        mode: peran === PERAN.RS ? "rs" : "wilayah",
        periode: value.periode,
        tahun: value.tahun,
        totalRS: kode.length,
        bulanan: susun(RL_BULANAN, kolomBulanan, bul),
        tahunan: susun(RL_TAHUNAN, kolomTahunan, tah),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ status: false, message: "Gagal mengambil status pelaporan" });
  }
};
