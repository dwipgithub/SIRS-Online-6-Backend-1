import dns from "node:dns";

// Pengaturan bersama untuk akses dari backend ke layanan luar
// (SSO akun-yankes, API Faskes, SATUSEHAT).
//
// Latar belakang (Des 2026, server produksi): DNS server kadang tidak
// menjawab query IPv6 (AAAA), sehingga setiap koneksi keluar Node.js
// tertahan ±5 detik dan login SSO tanpa batas waktu menggantung selamanya.
// File ini HARUS di-import paling awal di index.js.

// ------------------------------------------------------------------
// 1) Pencarian alamat (DNS) hanya IPv4
//    Server tidak memakai IPv6, jadi query AAAA tidak diperlukan.
//    Nonaktifkan dengan PAKSA_IPV4=false di .env bila suatu saat perlu IPv6.
// ------------------------------------------------------------------
const lookupAsli = dns.lookup;
dns.lookup = function (host, opsi, callback) {
  if (process.env.PAKSA_IPV4 === "false") {
    return lookupAsli.call(dns, host, opsi, callback);
  }
  if (typeof opsi === "function") {
    callback = opsi;
    opsi = {};
  } else if (typeof opsi === "number") {
    opsi = { family: opsi };
  }
  return lookupAsli.call(dns, host, { ...(opsi || {}), family: 4 }, callback);
};

// ------------------------------------------------------------------
// 2) Batas waktu (milidetik) per layanan luar
// ------------------------------------------------------------------
export const BATAS_WAKTU = {
  SSO: 15000, // normal < 1 detik; pengguna sedang menunggu di layar login
  API_FASKES: 15000, // 1 halaman 1000 RS ±9-10 detik; gagal -> data cadangan DB
  SATUSEHAT: 30000, // data RL bisa ribuan baris
};

// ------------------------------------------------------------------
// 3) Penggolongan & pencatatan kegagalan
// ------------------------------------------------------------------
const KODE_TIMEOUT = new Set(["ECONNABORTED", "ETIMEDOUT", "ESOCKETTIMEDOUT"]);

/**
 * Jenis kegagalan axios:
 *  "respons" - layanan menjawab dengan status error (4xx/5xx)
 *  "timeout" - tidak ada jawaban dalam batas waktu
 *  "koneksi" - tidak bisa terhubung (DNS gagal, ditolak, terputus, ...)
 */
export const jenisGagalLuar = (error) => {
  if (error && error.response) return "respons";
  if (
    error &&
    (KODE_TIMEOUT.has(error.code) || /timeout/i.test(error.message || ""))
  )
    return "timeout";
  return "koneksi";
};

/** Tulis detail teknis kegagalan ke log server (bukan untuk pengguna). */
export const catatGagalLuar = (layanan, error, mulai) => {
  const lama = Date.now() - mulai;
  const detail = error.response
    ? `HTTP ${error.response.status}`
    : `${error.code || "-"} ${error.message || ""}`.trim();
  let host = "-";
  try {
    host = new URL(error.config && error.config.url).host;
  } catch (_) {
    // url tidak tersedia
  }
  console.error(
    `[${layanan}] gagal setelah ${lama} ms (${jenisGagalLuar(error)}): ${detail} ${host}`
  );
};
