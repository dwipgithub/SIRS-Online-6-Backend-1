import crypto from "crypto";
import dotenv from "dotenv";
dotenv.config();

// "Segel" untuk data pratinjau (mis. hasil tarik SATUSEHAT) agar saat Simpan
// server bisa memastikan data yang dikirim balik browser SAMA PERSIS dengan
// yang dikirim server, tanpa memanggil API sumber lagi.
// Segel = HMAC-SHA256 atas isi data + konteks (kode RS, periode, waktu tarik).
// Kunci: SEGEL_PRATINJAU_SECRET (opsional) atau diturunkan dari
// ACCESS_TOKEN_SECRET (dengan label berbeda, bukan kunci JWT apa adanya).

const kunci = () => {
  const dasar = process.env.SEGEL_PRATINJAU_SECRET || process.env.ACCESS_TOKEN_SECRET;
  if (!dasar) throw new Error("Kunci segel pratinjau belum diatur");
  return crypto.createHash("sha256").update(`segel-pratinjau:${dasar}`).digest();
};

/** Buat segel dari objek (urutan kunci harus sudah tetap/kanonik) */
export const buatSegel = (isi) =>
  crypto.createHmac("sha256", kunci()).update(JSON.stringify(isi)).digest("hex");

/** Cek segel (perbandingan waktu-konstan) */
export const cekSegel = (isi, segel) => {
  const harap = Buffer.from(buatSegel(isi), "hex");
  const dapat = Buffer.from(String(segel || ""), "hex");
  return harap.length === dapat.length && crypto.timingSafeEqual(harap, dapat);
};
