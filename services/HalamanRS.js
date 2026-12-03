import { ambilInfoRS } from "./WilayahRSService.js";

// Pagination "per RS" untuk endpoint RL yang menampilkan banyak RS
// (filter Dinkes/Kemenkes). Satu halaman berisi N rumah sakit, bukan N baris,
// agar data satu RS tidak terpotong di dua halaman. Contoh pemakaian:
// controllers/RLTigaTitikDuaController.js (getRLTigaTitikDua).

export const RS_PER_HALAMAN_DEFAULT = 10;
export const MAKS_RS_PER_HALAMAN = 100;

/**
 * Urutkan kode RS menurut nama RS (lalu kode) dan sediakan pencari nama.
 * @param {string[]} kodeList  kode RS (mis. RS yang punya data pada periode)
 * @returns {Promise<{urut: string[], namaRS: (kode) => string|null}>}
 */
export const urutkanMenurutNama = async (kodeList) => {
  const daftar = [...new Set((kodeList || []).map(String))];
  const info = daftar.length ? await ambilInfoRS(daftar) : new Map();
  const namaRS = (kode) => (info.get(String(kode)) || {}).nama || null;
  const urut = daftar.sort(
    (a, b) =>
      String(namaRS(a) || "").localeCompare(String(namaRS(b) || ""), "id") ||
      a.localeCompare(b)
  );
  return { urut, namaRS };
};

/**
 * Potong daftar RS untuk satu halaman dan susun objek pagination standar.
 * @param {string[]} urut         kode RS yang punya data, sudah terurut
 * @param {number}   rsDipilih    jumlah RS yang dipilih user (req.aksesRS.kode.length)
 * @param {number}   page         halaman (mulai 1)
 * @param {number}   limit        RS per halaman
 */
export const potongHalaman = (urut, rsDipilih, page = 1, limit = RS_PER_HALAMAN_DEFAULT) => {
  const kodeHalaman = urut.slice((page - 1) * limit, page * limit);
  return {
    kodeHalaman,
    pagination: {
      page,
      limit,
      totalRS: urut.length,
      totalHalaman: Math.ceil(urut.length / limit),
      rsDipilih,
      rsTanpaData: rsDipilih - urut.length,
    },
  };
};

/**
 * Urutkan baris data mengikuti urutan RS di halaman (baris dalam satu RS
 * tetap pada urutan aslinya).
 * @param {object[]} rows         baris dengan kolom rs_id
 * @param {string[]} kodeHalaman  urutan RS
 */
export const urutkanBarisPerRS = (rows, kodeHalaman) => {
  const posisi = new Map(kodeHalaman.map((k, i) => [String(k), i]));
  return [...rows].sort(
    (a, b) => (posisi.get(String(a.rs_id)) ?? 1e9) - (posisi.get(String(b.rs_id)) ?? 1e9)
  );
};
