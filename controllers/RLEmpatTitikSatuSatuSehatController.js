import Joi from "joi";
import { QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { PERAN, peranDari } from "../config/peran.js";
import { ambilOrganizationId, ambilOrganizationIdBanyak, ambilSatuSehat } from "../services/SatuSehatService.js";
import { simpanDraft, ambilDraft, hapusDraft, BERLAKU_MENIT } from "../services/DraftPratinjau.js";

// ===================================================================
// Tab SATUSEHAT RL 4.1 Morbiditas Pasien Rawat Inap
// API: {{base_url}}/rl41?bulan_laporan=YYYY-MM&organization_id=..  -> data[] per kode ICD
// Data per bulan bisa sangat banyak (ribuan kode ICD x 113 kolom), sehingga:
//   - Pratinjau disimpan sebagai DRAFT di memori server (services/DraftPratinjau.js);
//     browser hanya menerima ringkasan + data per halaman, Simpan cukup kirim ID draft.
//   - Simpan massal per 500 baris (upsert, kunci unik organization_id+bulan_laporan+kode_icd).
//   - Tampilan & rekap: pagination, pencarian, urut dari jumlah terbanyak, total di server.
//   - RS: data sendiri. Dinkes/Kemenkes: REKAP WILAYAH (jumlah per kode ICD untuk
//     semua RS terpilih; baca saja).
// Nama kolom tabel mengikuti formulir SIRS RL 4.1 (database/rl_empat_titik_satu_satusehat.sql):
//   kelompok_umur["75-79 tahun"].L -> golongan_umur_75_79_tahun_laki_laki
//   jumlah_keluar_hidup_mati        -> tidak disimpan
//   jumlah_keluar_mati.P            -> jumlah_pasien_keluar_mati_perempuan, id -> id_satusehat
// Nama diagnosis kosong dari SATUSEHAT -> diambil dari master icd (description_code).
// ===================================================================

const TABEL = "rl_empat_titik_satu_satusehat";
const POLA_PERIODE = /^\d{4}-(0?[1-9]|1[0-2])$/;
const PER_HALAMAN = 50;
const UKURAN_BLOK = 500;

// 25 golongan umur: [kolom (tanpa _laki_laki/_perempuan), label formulir SIRS, label rentang SATUSEHAT]
// Nama kolom mengikuti formulir SIRS RL 4.1 (database/rl_empat_titik_satu_satusehat.sql)
export const UMUR_RL41 = [
  ["golongan_umur_kurang_1_jam", "< 1 Jam", ["< 1 jam"]],
  ["golongan_umur_1_23_jam", "1 - 23 Jam", ["1-23 jam"]],
  ["golongan_umur_1_7_hari", "1 - 7 Hari", ["1-7 hari"]],
  ["golongan_umur_8_28_hari", "8 - 28 Hari", ["8-28 hari"]],
  ["golongan_umur_29_hari_kurang_3_bulan", "29 Hari - <3 Bulan", ["29 hari - < 3 bulan"]],
  ["golongan_umur_3_kurang_6_bulan", "3 - <6 Bulan", ["3 - < 6 bulan"]],
  ["golongan_umur_6_11_bulan", "6 - 11 Bulan", ["6-11 bulan"]],
  ["golongan_umur_1_4_tahun", "1 - 4 Tahun", ["1-4 tahun"]],
  ["golongan_umur_5_9_tahun", "5 - 9 Tahun", ["5-9 tahun"]],
  ["golongan_umur_10_14_tahun", "10 - 14 Tahun", ["10-14 tahun"]],
  ["golongan_umur_15_19_tahun", "15 - 19 Tahun", ["15-19 tahun"]],
  ["golongan_umur_20_24_tahun", "20 - 24 Tahun", ["20-24 tahun"]],
  ["golongan_umur_25_29_tahun", "25 - 29 Tahun", ["25-29 tahun"]],
  ["golongan_umur_30_34_tahun", "30 - 34 Tahun", ["30-34 tahun"]],
  ["golongan_umur_35_39_tahun", "35 - 39 Tahun", ["35-39 tahun"]],
  ["golongan_umur_40_44_tahun", "40 - 44 Tahun", ["40-44 tahun"]],
  ["golongan_umur_45_49_tahun", "45 - 49 Tahun", ["45-49 tahun"]],
  ["golongan_umur_50_54_tahun", "50 - 54 Tahun", ["50-54 tahun"]],
  ["golongan_umur_55_59_tahun", "55 - 59 Tahun", ["55-59 tahun"]],
  ["golongan_umur_60_64_tahun", "60 - 64 Tahun", ["60-64 tahun"]],
  ["golongan_umur_65_69_tahun", "65 - 69 Tahun", ["65-69 tahun"]],
  ["golongan_umur_70_74_tahun", "70 - 74 Tahun", ["70-74 tahun"]],
  ["golongan_umur_75_79_tahun", "75 - 79 Tahun", ["75-79 tahun"]],
  ["golongan_umur_80_84_tahun", "80 - 84 Tahun", ["80-84 tahun"]],
  ["golongan_umur_lebih_sama_85_tahun", "≥ 85 Tahun", ["≥ 85 tahun", ">= 85 tahun", "> 85 tahun"]],
];
const normal = (t) => String(t || "").toLowerCase().replace(/\s+/g, "");
const kolomDariLabel = new Map(UMUR_RL41.flatMap(([kolom, , label]) => label.map((l) => [normal(l), kolom])));

// Semua kolom angka tabel (urutan tetap) — lihat database/rl_empat_titik_satu_satusehat.sql
const KOLOM_RINGKAS = [
  "jumlah_pasien_keluar_mati_laki_laki", "jumlah_pasien_keluar_mati_perempuan", "jumlah_pasien_keluar_mati_total",
];
const KOLOM_UMUR = UMUR_RL41.flatMap(([kolom]) => [`${kolom}_laki_laki`, `${kolom}_perempuan`]);
const KOLOM_ANGKA = [...KOLOM_RINGKAS, ...KOLOM_UMUR];
// Total pasien keluar (hidup & mati) per kode ICD = jumlah seluruh golongan umur
// (kolom jumlah hidup & mati tidak disimpan); dipakai untuk urutan
const totalUmur = (r) => KOLOM_UMUR.reduce((s, k) => s + bil(r[k]), 0);
const SQL_TOTAL_UMUR = KOLOM_UMUR.map((k) => `SUM(t.\`${k}\`)`).join(" + ");

const bil = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.trunc(Number(v))) : 0);
const keBulan = (p) => {
  const [t, b] = String(p).split("-").map(Number);
  return `${t}-${String(b).padStart(2, "0")}`;
};
const tanggalDb = (bulan) => `${bulan}-01`;

// Satu item SATUSEHAT -> baris (nama kolom = kolom tabel)
const labelTakDikenal = new Set();
const dariApi = (x) => {
  const b = {
    id_satusehat: String(x.id || ""),
    kode_icd: String(x.kode_icd || "").trim(),
    diagnosis: String(x.diagnosis || ""),
  };
  KOLOM_ANGKA.forEach((k) => { b[k] = 0; });
  const m = x.jumlah_keluar_mati || {};
  b.jumlah_pasien_keluar_mati_laki_laki = bil(m.L);
  b.jumlah_pasien_keluar_mati_perempuan = bil(m.P);
  b.jumlah_pasien_keluar_mati_total = bil(m.total);
  (x.kelompok_umur || []).forEach((u) => {
    const kolom = kolomDariLabel.get(normal(u.rentang));
    if (!kolom) { labelTakDikenal.add(u.rentang); return; }
    b[`${kolom}_laki_laki`] += bil(u.L);
    b[`${kolom}_perempuan`] += bil(u.P);
  });
  return b;
};

const sama = (a, b) => KOLOM_ANGKA.every((k) => bil(a[k]) === bil(b[k]));

// Nama diagnosis dari master icd
const namaIcd = async (kodeList) => {
  const kode = [...new Set(kodeList.filter(Boolean))];
  if (!kode.length) return new Map();
  const rows = await databaseSIRS.query(
    "SELECT icd_code, description_code FROM icd WHERE icd_code IN (?)",
    { type: QueryTypes.SELECT, replacements: [kode] }
  );
  return new Map(rows.map((r) => [String(r.icd_code), r.description_code]));
};

const orgDariUser = async (req, res) => {
  const org = await ambilOrganizationId(req.user.satKerId);
  if (!org) {
    res.status(404).send({ status: false, message: "Organization ID SATUSEHAT untuk rumah sakit ini belum terdaftar" });
    return null;
  }
  return org;
};

const salah = (res, error) => res.status(400).send({ status: false, message: error.details[0].message });
const SKEMA_HALAMAN = {
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(200),
  cari: Joi.string().allow("").max(100),
};

// Saring + urut + potong halaman untuk array baris (draft)
const halamanArray = (rows, { page = 1, limit = PER_HALAMAN, cari = "" }) => {
  const kata = String(cari).trim().toLowerCase();
  const tersaring = kata
    ? rows.filter((r) => r.kode_icd.toLowerCase().includes(kata) || String(r.diagnosis || "").toLowerCase().includes(kata))
    : rows;
  return {
    rows: tersaring.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, totalBaris: tersaring.length, totalHalaman: Math.ceil(tersaring.length / limit) },
  };
};

const jumlahkan = (rows) => {
  const t = {};
  KOLOM_ANGKA.forEach((k) => { t[k] = rows.reduce((s, r) => s + bil(r[k]), 0); });
  return t;
};

// ---------------- GET data tersimpan / rekap wilayah ----------------
// RS: data sendiri; Dinkes/Kemenkes: jumlah per kode ICD untuk RS terpilih (req.aksesRS)
export const getRLEmpatTitikSatuSatuSehat = async (req, res) => {
  const { error, value } = Joi.object({
    periode: Joi.string().pattern(POLA_PERIODE).required(),
    rsId: Joi.string(),
    semuaWilayah: Joi.string().valid("0", "1"),
    provinsiId: Joi.string(),
    kabKotaId: Joi.string(),
    ...SKEMA_HALAMAN,
  }).validate(req.query);
  if (error) return salah(res, error);

  const bulan = keBulan(value.periode);
  const page = value.page || 1;
  const limit = value.limit || PER_HALAMAN;
  try {
    const rs = peranDari(req.user) === PERAN.RS;
    let daftarOrg;
    let info = {};
    if (rs) {
      const org = await orgDariUser(req, res);
      if (!org) return;
      daftarOrg = [org];
      info = { organization_id: org };
    } else {
      const kode = (req.aksesRS && req.aksesRS.kode) || [];
      const peta = await ambilOrganizationIdBanyak(kode);
      daftarOrg = [...new Set(peta.values())];
      info = { rsDipilih: kode.length, rsTanpaOrganisasi: kode.length - peta.size };
    }
    const kosong = { mode: rs ? "rs" : "wilayah", bulan_laporan: bulan, ...info, rows: [], total: jumlahkan([]),
      pagination: { page, limit, totalBaris: 0, totalHalaman: 0 }, disimpan: null, rsBerdata: 0 };
    if (!daftarOrg.length) return res.status(200).send({ status: true, message: "data not found", data: kosong });

    const kata = String(value.cari || "").trim();
    const filterCari = kata ? " AND (t.kode_icd LIKE ? OR i.description_code LIKE ? OR t.diagnosis LIKE ?)" : "";
    const nilaiCari = kata ? [`%${kata}%`, `%${kata}%`, `%${kata}%`] : [];
    const dasar =
      `FROM \`${TABEL}\` t LEFT JOIN icd i ON i.icd_code = t.kode_icd ` +
      "WHERE t.organization_id IN (?) AND t.bulan_laporan = ?" + filterCari;
    const nilaiDasar = [daftarOrg, tanggalDb(bulan), ...nilaiCari];
    const sum = KOLOM_ANGKA.map((k) => `COALESCE(SUM(t.\`${k}\`),0) AS \`${k}\``).join(", ");

    const [ringkas] = await databaseSIRS.query(
      `SELECT COUNT(DISTINCT t.kode_icd) AS jumlah_icd, COUNT(DISTINCT t.organization_id) AS rs_berdata, ` +
        `MAX(COALESCE(t.updated_at, t.created_at)) AS disimpan, ${sum} ${dasar}`,
      { type: QueryTypes.SELECT, replacements: nilaiDasar }
    );
    const rows = await databaseSIRS.query(
      `SELECT t.kode_icd, MAX(COALESCE(NULLIF(t.diagnosis,''), i.description_code)) AS diagnosis, ` +
        `COUNT(DISTINCT t.organization_id) AS jumlah_rs, ${sum} ${dasar} ` +
        `GROUP BY t.kode_icd ORDER BY (${SQL_TOTAL_UMUR}) DESC, t.kode_icd LIMIT ? OFFSET ?`,
      { type: QueryTypes.SELECT, replacements: [...nilaiDasar, limit, (page - 1) * limit] }
    );
    const total = {};
    KOLOM_ANGKA.forEach((k) => { total[k] = bil(ringkas[k]); });
    const jumlah = bil(ringkas.jumlah_icd);
    res.status(200).send({
      status: true,
      message: rows.length ? "data found" : "data not found",
      data: {
        ...kosong,
        rows: rows.map((r) => { const b = { ...r, jumlah_rs: bil(r.jumlah_rs) }; KOLOM_ANGKA.forEach((k) => { b[k] = bil(r[k]); }); return b; }),
        total,
        pagination: { page, limit, totalBaris: jumlah, totalHalaman: Math.ceil(jumlah / limit) },
        disimpan: ringkas.disimpan,
        rsBerdata: bil(ringkas.rs_berdata),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ status: false, message: "Gagal membaca data SATUSEHAT RL 4.1" });
  }
};

// ---------------- GET pratinjau (tarik SATUSEHAT -> draft) ----------------
export const getPratinjauRLEmpatTitikSatuSatuSehat = async (req, res) => {
  const { error, value } = Joi.object({ periode: Joi.string().pattern(POLA_PERIODE).required() }).validate(req.query);
  if (error) return salah(res, error);
  try {
    const org = await orgDariUser(req, res);
    if (!org) return;
    const bulan = keBulan(value.periode);
    let hasil;
    try {
      hasil = await ambilSatuSehat("/rl41", { bulan_laporan: bulan, organization_id: org });
    } catch (err) {
      console.error(err.message);
      return res.status(err.status || 502).send({ status: false, message: err.message });
    }
    labelTakDikenal.clear();
    const daftar = Array.isArray(hasil) ? hasil : (hasil && hasil.data) || [];
    // gabungkan bila kode ICD muncul lebih dari sekali
    const peta = new Map();
    daftar.map(dariApi).filter((r) => r.kode_icd).forEach((r) => {
      const ada = peta.get(r.kode_icd);
      if (!ada) peta.set(r.kode_icd, r);
      else KOLOM_ANGKA.forEach((k) => { ada[k] += r[k]; });
    });
    if (labelTakDikenal.size) console.warn(`[SATUSEHAT RL 4.1] rentang umur tidak dikenal: ${[...labelTakDikenal].join(", ")}`);

    // nama diagnosis dari master icd bila kosong
    const nama = await namaIcd([...peta.keys()]);
    const rows = [...peta.values()]
      .map((r) => ({ ...r, diagnosis: r.diagnosis || nama.get(r.kode_icd) || "" }))
      .sort((a, b) => totalUmur(b) - totalUmur(a) || a.kode_icd.localeCompare(b.kode_icd));

    // bandingkan dengan data tersimpan
    const lamaRows = await databaseSIRS.query(
      `SELECT * FROM \`${TABEL}\` WHERE organization_id = ? AND bulan_laporan = ?`,
      { type: QueryTypes.SELECT, replacements: [org, tanggalDb(bulan)] }
    );
    const lama = new Map(lamaRows.map((r) => [String(r.kode_icd), r]));
    let baru = 0;
    let berubah = 0;
    rows.forEach((r) => {
      const l = lama.get(r.kode_icd);
      if (!l) { r.status = lama.size ? "baru" : ""; if (lama.size) baru += 1; }
      else if (!sama(l, r)) {
        r.status = "berubah";
        berubah += 1;
        r.lama = Object.fromEntries(KOLOM_ANGKA.filter((k) => bil(l[k]) !== bil(r[k])).map((k) => [k, bil(l[k])]));
      } else r.status = "";
    });
    const hilang = [...lama.keys()].filter((k) => !peta.has(k)).length;

    const diambil = new Date().toISOString();
    const idDraft = simpanDraft({ rl: "rl41", rs: String(req.user.satKerId), org, bulan, diambil, rows });
    const halaman = halamanArray(rows, { page: 1, limit: PER_HALAMAN });
    res.status(200).send({
      status: true,
      message: rows.length ? "data found" : "data not found",
      data: {
        organization_id: org,
        bulan_laporan: bulan,
        diambil,
        berlaku_menit: BERLAKU_MENIT,
        draft: idDraft,
        ringkasan: { jumlah_icd: rows.length, baru, berubah, hilang, adaTersimpan: lama.size > 0, rentangTakDikenal: [...labelTakDikenal] },
        total: jumlahkan(rows),
        ...halaman,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ status: false, message: "Gagal mengambil pratinjau SATUSEHAT RL 4.1" });
  }
};

// ---------------- GET halaman draft ----------------
export const getHalamanDraftRLEmpatTitikSatu = async (req, res) => {
  const { error, value } = Joi.object({ ...SKEMA_HALAMAN, hanyaBerubah: Joi.string().valid("0", "1") }).validate(req.query);
  if (error) return salah(res, error);
  const d = ambilDraft(req.params.draft);
  if (!d || d.rl !== "rl41" || d.rs !== String(req.user.satKerId)) {
    return res.status(404).send({ status: false, message: "Pratinjau sudah kedaluwarsa, silakan tarik ulang dari SATUSEHAT" });
  }
  const sumber = value.hanyaBerubah === "1" ? d.rows.filter((r) => r.status) : d.rows;
  res.status(200).send({ status: true, data: halamanArray(sumber, { page: value.page || 1, limit: value.limit || PER_HALAMAN, cari: value.cari || "" }) });
};

// ---------------- POST simpan draft ----------------
export const simpanRLEmpatTitikSatuSatuSehat = async (req, res) => {
  const { error, value } = Joi.object({ draft: Joi.string().guid().required() }).validate(req.body);
  if (error) return salah(res, error);
  const d = ambilDraft(value.draft);
  if (!d || d.rl !== "rl41" || d.rs !== String(req.user.satKerId)) {
    return res.status(400).send({ status: false, message: "Pratinjau sudah kedaluwarsa, silakan tarik ulang dari SATUSEHAT" });
  }
  if (!d.rows.length) {
    return res.status(400).send({ status: false, message: "Tidak ada data SATUSEHAT untuk disimpan" });
  }
  try {
    const kolom =["organization_id", "bulan_laporan", "id_satusehat", "kode_icd", "diagnosis", ...KOLOM_ANGKA];
    const ubah = ["id_satusehat", "diagnosis", ...KOLOM_ANGKA].map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(", ");
    const tgl = tanggalDb(d.bulan);
    const transaksi = await databaseSIRS.transaction();
    try {
      for (let i = 0; i < d.rows.length; i += UKURAN_BLOK) {
        const blok = d.rows.slice(i, i + UKURAN_BLOK);
        await databaseSIRS.query(
          `INSERT INTO \`${TABEL}\` (${kolom.map((c) => `\`${c}\``).join(", ")}) VALUES ` +
            blok.map(() => `(${kolom.map(() => "?").join(", ")})`).join(", ") +
            ` ON DUPLICATE KEY UPDATE ${ubah}`,
          {
            transaction: transaksi,
            replacements: blok.flatMap((r) => [
              d.org, tgl, r.id_satusehat || null, r.kode_icd, r.diagnosis || "", ...KOLOM_ANGKA.map((k) => bil(r[k])),
            ]),
          }
        );
      }
      const kodeBaru = d.rows.map((r) => r.kode_icd);
      await databaseSIRS.query(
        `DELETE FROM \`${TABEL}\` WHERE organization_id = ? AND bulan_laporan = ?` + (kodeBaru.length ? " AND kode_icd NOT IN (?)" : ""),
        { transaction: transaksi, replacements: kodeBaru.length ? [d.org, tgl, kodeBaru] : [d.org, tgl] }
      );
      const [{ jumlah }] = await databaseSIRS.query(
        `SELECT COUNT(*) AS jumlah FROM \`${TABEL}\` WHERE organization_id = ? AND bulan_laporan = ?`,
        { transaction: transaksi, type: QueryTypes.SELECT, replacements: [d.org, tgl] }
      );
      if (Number(jumlah) !== d.rows.length) {
        await transaksi.rollback();
        return res.status(500).send({ status: false, message: `Data tidak dapat disimpan: jumlah baris tidak sesuai (periksa kunci unik tabel ${TABEL}). Tidak ada data yang diubah.` });
      }
      await transaksi.commit();
    } catch (err) {
      await transaksi.rollback();
      throw err;
    }
    hapusDraft(value.draft);
    res.status(200).send({ status: true, message: "Data SATUSEHAT berhasil disimpan", data: { jumlah_icd: d.rows.length, bulan_laporan: d.bulan } });
  } catch (err) {
    console.error(err);
    res.status(500).send({ status: false, message: "Gagal menyimpan data SATUSEHAT RL 4.1" });
  }
};
