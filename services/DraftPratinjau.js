import crypto from "crypto";

// Penyimpanan sementara (memori server) untuk pratinjau data besar, mis.
// RL 4.1 SATUSEHAT yang bisa berisi ribuan baris. Browser hanya memegang ID
// draft; saat Simpan, server memakai isi draft ini (tanpa memanggil SATUSEHAT
// lagi dan tanpa data dikirim balik dari browser).
// Catatan: draft hilang bila backend di-restart dan tidak dibagi antar-instance
// (pm2 cluster); pengguna cukup menarik ulang.

const BERLAKU_MS = 30 * 60 * 1000;
const MAKS_DRAFT = 200;
const draft = new Map(); // id -> { isi, kedaluwarsa }

const bersihkan = () => {
  const kini = Date.now();
  for (const [id, d] of draft) if (d.kedaluwarsa <= kini) draft.delete(id);
  while (draft.size > MAKS_DRAFT) draft.delete(draft.keys().next().value);
};

export const BERLAKU_MENIT = BERLAKU_MS / 60000;

/** Simpan isi draft, kembalikan id */
export const simpanDraft = (isi) => {
  bersihkan();
  const id = crypto.randomUUID();
  draft.set(id, { isi, kedaluwarsa: Date.now() + BERLAKU_MS });
  return id;
};

/** Ambil isi draft (null bila tidak ada/kedaluwarsa) */
export const ambilDraft = (id) => {
  const d = draft.get(String(id || ""));
  if (!d) return null;
  if (d.kedaluwarsa <= Date.now()) {
    draft.delete(id);
    return null;
  }
  return d.isi;
};

export const hapusDraft = (id) => draft.delete(String(id || ""));
