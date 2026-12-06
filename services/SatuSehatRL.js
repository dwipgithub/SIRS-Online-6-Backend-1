import Joi from "joi";
import { QueryTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";
import { PERAN, peranDari } from "../config/peran.js";
import { ambilOrganizationId, ambilOrganizationIdBanyak, ambilSatuSehat } from "./SatuSehatService.js";
import { buatSegel, cekSegel } from "./SegelPratinjau.js";
import { MAKS_RS_PER_HALAMAN, urutkanMenurutNama, potongHalaman, urutkanBarisPerRS } from "./HalamanRS.js";

// ===================================================================
// Tab SATUSEHAT generik per RL (aturan sama dengan RL 3.2):
//   GET  /<url>            data TERSIMPAN (RS: sendiri; Dinkes/Kemenkes: RS di
//                          wilayah via cekWilayahRS, baca saja, pagination per RS)
//   GET  /<url>/pratinjau  tarik SATUSEHAT, beri segel (RS saja, tidak disimpan)
//   POST /<url>            simpan pratinjau bersegel (RS saja, tanpa memanggil
//                          SATUSEHAT lagi)
//
// Konfigurasi per RL (contoh: controllers/RLTigaTitikTigaController.js):
// {
//   kode: "rl33", label: "RL 3.3",
//   path: "/rl33", paramBulan        // {{base_url}}/rl33 (base_url = SATUSEHAT_BASE_URL): "month_year", paramOrg: "ihs_organization",
//   daftar: (data) => data.data_pelayanan,        // array baris dari respons
//   saring: (x) => x.jenis_pelayanan !== "TOTAL",  // baris yang dipakai
//   tabel: "rl_tiga_titik_tiga_satusehat", kolomBulan: "month_year", kolomOrg: "ihs_organization",
//   teks:  [["kategori","kategori"], ["jenis_pelayanan","jenis_pelayanan"]], // [kunciTampil, kolomDb]
//   angka: [["total_pasien_rujukan","total_pasien_rujukan", (x) => x.total_pasien_rujukan], ...],
//          // elemen ke-4 opsional { desimal: true }: angka desimal (2 angka di
//          // belakang koma) yang boleh kosong (null tetap null, mis. rata-rata RL 3.8)
//   kunci: ["kategori","jenis_pelayanan"],         // identitas baris (untuk tanda perbedaan)
//   modeSimpan: "upsert" | "ganti",                // opsional, default "upsert"
//   tahunan: true,                                 // opsional: laporan tahunan; periode
//                                                  // "YYYY", kolomBulan berisi tahun (INT)
// }
// modeSimpan "upsert": tabel harus punya kunci unik (kolomOrg + kolomBulan +
//   kolom teks pembeda); baris di-upsert (ON DUPLICATE KEY), created_at tetap.
// modeSimpan "ganti": untuk tabel TANPA kunci unik; data bulan itu dihapus lalu
//   dimasukkan ulang dalam satu transaksi.
// Respons berupa satu objek (bukan daftar)? cukup `daftar: (data) => [data]`.
// ===================================================================

const PRATINJAU_BERLAKU_MS = 30 * 60 * 1000;
const POLA_PERIODE = /^\d{4}-(0?[1-9]|1[0-2])$/;
const bilangan = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.trunc(Number(v))) : 0);
// Desimal yang boleh kosong: null/""/bukan angka -> null, selain itu dibulatkan 2 desimal
const desimal = (v) =>
  v === null || v === undefined || v === "" || !Number.isFinite(Number(v))
    ? null
    : Math.round(Number(v) * 100) / 100;

const keBulan = (periode) => {
  const [t, b] = String(periode).split("-").map(Number);
  return `${t}-${String(b).padStart(2, "0")}`;
};

// Tipe kolom bulan (DATE -> "YYYY-MM-01", selain itu "YYYY-MM"), dicek sekali per tabel
const cacheTipe = new Map();
const nilaiBulanDb = async (tabel, kolom, bulan) => {
  const kunci = `${tabel}.${kolom}`;
  if (!cacheTipe.has(kunci)) {
    const [k] = await databaseSIRS.query(`SHOW COLUMNS FROM \`${tabel}\` LIKE ?`, {
      type: QueryTypes.SELECT,
      replacements: [kolom],
    });
    cacheTipe.set(kunci, k && /^date/i.test(k.Type) ? "date" : "teks");
  }
  return cacheTipe.get(kunci) === "date" ? `${bulan}-01` : bulan;
};

export const buatSatuSehatRL = (k) => {
  if (!/^[a-z_]+$/.test(k.tabel) || !/^[a-z_]+$/.test(k.kolomBulan) || !/^[a-z_]+$/.test(k.kolomOrg)) {
    throw new Error("Nama tabel/kolom SATUSEHAT tidak valid");
  }

  // Periode: bulanan "YYYY-M" (default) atau tahunan "YYYY" (k.tahunan, mis. RL 3.11)
  const polaPeriode = k.tahunan ? /^\d{4}$/ : POLA_PERIODE;
  const periodeKe = (p) => (k.tahunan ? String(Number(p)) : keBulan(p));
  // Nilai kolom periode di database: tahun (INT) atau bulan (DATE/teks)
  const nilaiDb = async (bulan) =>
    k.tahunan ? Number(bulan) : nilaiBulanDb(k.tabel, k.kolomBulan, bulan);

  // Bentuk kanonik baris (urutan kunci tetap) — untuk segel, simpan & tampil
  const kanonik = (r) => {
    const b = {};
    k.teks.forEach(([t]) => { b[t] = String(r[t] == null ? "" : r[t]); });
    k.angka.forEach(([a, , , opsi]) => { b[a] = opsi && opsi.desimal ? desimal(r[a]) : bilangan(r[a]); });
    return b;
  };
  const dariApi = (x) => {
    const b = {};
    k.teks.forEach(([t]) => { b[t] = x[t]; });
    k.angka.forEach(([a, , ambil]) => { b[a] = ambil(x); });
    return kanonik(b);
  };
  const dariDb = (row) => {
    const b = {};
    k.teks.forEach(([t, kol]) => { b[t] = row[kol]; });
    k.angka.forEach(([a, kol]) => { b[a] = row[kol]; });
    return kanonik(b);
  };

  const orgDariUser = async (req, res) => {
    const org = await ambilOrganizationId(req.user.satKerId);
    if (!org) {
      res.status(404).send({ status: false, message: "Organization ID SATUSEHAT untuk rumah sakit ini belum terdaftar" });
      return null;
    }
    return org;
  };

  const bacaTersimpan = async (org, bulan) => {
    const rows = await databaseSIRS.query(
      `SELECT * FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` = ? AND \`${k.kolomBulan}\` = ? ORDER BY id`,
      { type: QueryTypes.SELECT, replacements: [org, await nilaiDb(bulan)] }
    );
    const disimpan = rows.reduce((t, r) => {
      const w = r.modified_at || r.updated_at || r.created_at;
      return w && (!t || new Date(w) > new Date(t)) ? w : t;
    }, null);
    return { rows: rows.map(dariDb), disimpan };
  };

  const salahValidasi = (res, error) =>
    res.status(400).send({ status: false, message: error.details[0].message });

  // ---------------- GET data tersimpan ----------------
  const getTersimpan = async (req, res) => {
    const { error, value } = Joi.object({
      periode: Joi.string().pattern(polaPeriode).required(),
      rsId: Joi.string(),
      semuaWilayah: Joi.string().valid("0", "1"),
      provinsiId: Joi.string(),
      kabKotaId: Joi.string(),
      page: Joi.number().integer().min(1),
      limit: Joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN),
    }).validate(req.query);
    if (error) return salahValidasi(res, error);
    const bulan = periodeKe(value.periode);

    try {
      if (peranDari(req.user) === PERAN.RS) {
        const org = await orgDariUser(req, res);
        if (!org) return;
        const { rows, disimpan } = await bacaTersimpan(org, bulan);
        return res.status(200).send({
          status: true,
          message: rows.length ? "data found" : "data not found",
          data: { mode: "rs", organization_id: org, bulan_laporan: bulan, disimpan, rows },
        });
      }

      // ---- banyak RS (Dinkes / Kemenkes), baca saja ----
      const kodeDipilih = (req.aksesRS && req.aksesRS.kode) || [];
      const page = value.page || 1;
      const limit = value.limit || 10;
      const petaOrg = await ambilOrganizationIdBanyak(kodeDipilih);
      const daftarOrg = [...new Set(petaOrg.values())];
      const nilaiBulan = await nilaiDb(bulan);

      let orgBerdata = new Set();
      if (daftarOrg.length) {
        const ada = await databaseSIRS.query(
          `SELECT DISTINCT \`${k.kolomOrg}\` AS org FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` IN (?) AND \`${k.kolomBulan}\` = ?`,
          { type: QueryTypes.SELECT, replacements: [daftarOrg, nilaiBulan] }
        );
        orgBerdata = new Set(ada.map((r) => String(r.org)));
      }
      const rsBerdata = kodeDipilih.filter((kode) => orgBerdata.has(petaOrg.get(String(kode))));
      const { urut, namaRS } = await urutkanMenurutNama(rsBerdata);
      const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit);

      let data = [];
      if (kodeHalaman.length) {
        const orgHalaman = kodeHalaman.map((kode) => petaOrg.get(String(kode)));
        const baris = await databaseSIRS.query(
          `SELECT * FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` IN (?) AND \`${k.kolomBulan}\` = ? ORDER BY id`,
          { type: QueryTypes.SELECT, replacements: [orgHalaman, nilaiBulan] }
        );
        const kodeDariOrg = new Map(kodeHalaman.map((kode) => [petaOrg.get(String(kode)), String(kode)]));
        data = urutkanBarisPerRS(
          baris.map((r) => {
            const rs_id = kodeDariOrg.get(String(r[k.kolomOrg]));
            return { ...dariDb(r), rs_id, nama_rs: namaRS(rs_id), organization_id: String(r[k.kolomOrg]), disimpan: r.modified_at || r.updated_at || r.created_at };
          }),
          kodeHalaman
        );
      }

      res.status(200).send({
        status: true,
        message: data.length ? "data found" : "data not found",
        data: {
          mode: "wilayah",
          bulan_laporan: bulan,
          rows: data,
          rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
          pagination,
          rsTanpaOrganisasi: kodeDipilih.length - petaOrg.size,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).send({ status: false, message: `Gagal membaca data SATUSEHAT ${k.label} tersimpan` });
    }
  };

  // ---------------- GET pratinjau ----------------
  const getPratinjau = async (req, res) => {
    const { error, value } = Joi.object({ periode: Joi.string().pattern(polaPeriode).required() }).validate(req.query);
    if (error) return salahValidasi(res, error);
    try {
      const org = await orgDariUser(req, res);
      if (!org) return;
      const bulan = periodeKe(value.periode);
      let hasil;
      try {
        hasil = await ambilSatuSehat(k.path, { [k.paramBulan]: bulan, [k.paramOrg]: org });
      } catch (err) {
        console.error(err.message);
        return res.status(err.status || 502).send({ status: false, message: err.message });
      }
      const rows = ((hasil && k.daftar(hasil)) || []).filter(k.saring || (() => true)).map(dariApi);
      const diambil = new Date().toISOString();
      const segel = buatSegel({ rl: k.kode, rs: String(req.user.satKerId), org, bulan, diambil, rows });
      res.status(200).send({
        status: true,
        message: rows.length ? "data found" : "data not found",
        data: {
          organization_id: org,
          bulan_laporan: bulan,
          diambil,
          berlaku_menit: PRATINJAU_BERLAKU_MS / 60000,
          segel,
          rows,
          tersimpan: await bacaTersimpan(org, bulan),
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).send({ status: false, message: `Gagal mengambil pratinjau SATUSEHAT ${k.label}` });
    }
  };

  // ---------------- POST simpan ----------------
  const simpan = async (req, res) => {
    const skemaBaris = Joi.object({
      ...Object.fromEntries(k.teks.map(([t]) => [t, Joi.string().allow("").max(150).required()])),
      ...Object.fromEntries(
        k.angka.map(([a, , , opsi]) => [
          a,
          opsi && opsi.desimal ? Joi.number().allow(null).required() : Joi.number().integer().min(0).required(),
        ])
      ),
    });
    const { error, value } = Joi.object({
      periode: Joi.string().pattern(polaPeriode).required(),
      diambil: Joi.string().isoDate().required(),
      segel: Joi.string().hex().length(64).required(),
      rows: Joi.array().items(skemaBaris).max(1000).required(),
    }).validate(req.body);
    if (error) return salahValidasi(res, error);

    try {
      const org = await orgDariUser(req, res);
      if (!org) return;
      const bulan = periodeKe(value.periode);
      const rows = value.rows.map(kanonik);

      const umur = Date.now() - new Date(value.diambil).getTime();
      if (!(umur >= 0 && umur <= PRATINJAU_BERLAKU_MS)) {
        return res.status(400).send({ status: false, message: "Pratinjau sudah kedaluwarsa, silakan tarik ulang dari SATUSEHAT" });
      }
      if (!cekSegel({ rl: k.kode, rs: String(req.user.satKerId), org, bulan, diambil: value.diambil, rows }, value.segel)) {
        return res.status(400).send({ status: false, message: "Data pratinjau tidak valid atau telah diubah, silakan tarik ulang dari SATUSEHAT" });
      }

      const nilaiBulan = await nilaiDb(bulan);
      const kolTeks = k.teks.map(([, kol]) => kol);
      const kolAngka = k.angka.map(([, kol]) => kol);
      const kolom = [k.kolomOrg, k.kolomBulan, ...kolTeks, ...kolAngka];
      const sql =
        `INSERT INTO \`${k.tabel}\` (${kolom.map((c) => `\`${c}\``).join(", ")}) VALUES (${kolom.map(() => "?").join(", ")}) ` +
        `ON DUPLICATE KEY UPDATE ${[...kolTeks, ...kolAngka].map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(", ")}`;

      const transaksi = await databaseSIRS.transaction();
      try {
        if (k.modeSimpan === "ganti") {
          // tabel tanpa kunci unik: hapus data bulan itu lalu masukkan ulang
          await databaseSIRS.query(
            `DELETE FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` = ? AND \`${k.kolomBulan}\` = ?`,
            { transaction: transaksi, replacements: [org, nilaiBulan] }
          );
          const sqlInsert =
            `INSERT INTO \`${k.tabel}\` (${kolom.map((c) => `\`${c}\``).join(", ")}) VALUES (${kolom.map(() => "?").join(", ")})`;
          for (const r of rows) {
            await databaseSIRS.query(sqlInsert, {
              transaction: transaksi,
              replacements: [org, nilaiBulan, ...k.teks.map(([t]) => r[t]), ...k.angka.map(([a]) => r[a])],
            });
          }

          // Pengaman: jumlah baris tersimpan harus sama dengan pratinjau. Bila tidak
          // (mis. kunci unik tabel kurang lengkap sehingga baris saling menimpa),
          // batalkan agar data tidak hilang diam-diam.
          const [{ jumlah: jumlahDb }] = await databaseSIRS.query(
            `SELECT COUNT(*) AS jumlah FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` = ? AND \`${k.kolomBulan}\` = ?`,
            { transaction: transaksi, type: QueryTypes.SELECT, replacements: [org, nilaiBulan] }
          );
          if (Number(jumlahDb) !== rows.length) {
            await transaksi.rollback();
            console.error(`[SATUSEHAT ${k.label}] baris tersimpan ${jumlahDb} != pratinjau ${rows.length}; periksa kunci unik tabel ${k.tabel}`);
            return res.status(500).send({
              status: false,
              message: `Data tidak dapat disimpan: struktur tabel ${k.tabel} tidak mendukung ${rows.length} baris per periode (periksa kunci unik tabel). Tidak ada data yang diubah.`,
            });
          }
          await transaksi.commit();
          return res.status(200).send({
            status: true,
            message: "Data SATUSEHAT berhasil disimpan",
            data: { organization_id: org, bulan_laporan: bulan, ...(await bacaTersimpan(org, bulan)) },
          });
        }
        const idTetap = [];
        for (const r of rows) {
          await databaseSIRS.query(sql, {
            transaction: transaksi,
            replacements: [org, nilaiBulan, ...k.teks.map(([t]) => r[t]), ...k.angka.map(([a]) => r[a])],
          });
          // id baris yang baru di-upsert (untuk menghapus baris lama yang tidak ada lagi)
          const [baris] = await databaseSIRS.query(
            `SELECT id FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` = ? AND \`${k.kolomBulan}\` = ? AND ` +
              k.kunci.map((t) => `\`${(k.teks.find((x) => x[0] === t) || [t, t])[1]}\` = ?`).join(" AND "),
            { transaction: transaksi, type: QueryTypes.SELECT, replacements: [org, nilaiBulan, ...k.kunci.map((t) => r[t])] }
          );
          if (baris) idTetap.push(baris.id);
        }
        await databaseSIRS.query(
          `DELETE FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` = ? AND \`${k.kolomBulan}\` = ?` + (idTetap.length ? " AND id NOT IN (?)" : ""),
          { transaction: transaksi, replacements: idTetap.length ? [org, nilaiBulan, idTetap] : [org, nilaiBulan] }
        );

        // Pengaman: jumlah baris tersimpan harus sama dengan pratinjau. Bila tidak
        // (mis. kunci unik tabel kurang lengkap sehingga baris saling menimpa),
        // batalkan agar data tidak hilang diam-diam.
        const [{ jumlah: jumlahDb }] = await databaseSIRS.query(
          `SELECT COUNT(*) AS jumlah FROM \`${k.tabel}\` WHERE \`${k.kolomOrg}\` = ? AND \`${k.kolomBulan}\` = ?`,
          { transaction: transaksi, type: QueryTypes.SELECT, replacements: [org, nilaiBulan] }
        );
        if (Number(jumlahDb) !== rows.length) {
          await transaksi.rollback();
          console.error(`[SATUSEHAT ${k.label}] baris tersimpan ${jumlahDb} != pratinjau ${rows.length}; periksa kunci unik tabel ${k.tabel}`);
          return res.status(500).send({
            status: false,
            message: `Data tidak dapat disimpan: struktur tabel ${k.tabel} tidak mendukung ${rows.length} baris per periode (periksa kunci unik tabel). Tidak ada data yang diubah.`,
          });
        }
        await transaksi.commit();
      } catch (err) {
        await transaksi.rollback();
        throw err;
      }

      res.status(200).send({
        status: true,
        message: "Data SATUSEHAT berhasil disimpan",
        data: { organization_id: org, bulan_laporan: bulan, ...(await bacaTersimpan(org, bulan)) },
      });
    } catch (err) {
      console.error(err);
      res.status(500).send({ status: false, message: `Gagal menyimpan data SATUSEHAT ${k.label}` });
    }
  };

  return { getTersimpan, getPratinjau, simpan };
};
