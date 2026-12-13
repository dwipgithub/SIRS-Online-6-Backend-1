import axios from "axios";
import { BATAS_WAKTU } from "../config/AksesLuar.js";
import dotenv from "dotenv";
import { ambilProfilRS } from "./ApiFaskesService.js";
import { ambilInfoRS } from "./WilayahRSService.js";
import { satu_sehat_id } from "../models/UserModel.js";
dotenv.config();

// Klien laporan RL dari SATUSEHAT (FHIR SIRS).
//   GET {SATUSEHAT_BASE_URL}/v1/rlreport/<rl>?bulan_laporan=YYYY-MM&organization_id=..
//   header X-API-Key: SATUSEHAT_API_KEY
// Base URL & API key HANYA dari .env (tidak boleh dari parameter request).

const TIMEOUT_MS = BATAS_WAKTU.SATUSEHAT;
const TTL_ORG_MS = 6 * 60 * 60 * 1000; // organization_id jarang berubah

const baseUrl = () =>
  String(process.env.SATUSEHAT_BASE_URL || "")
    .replace(/\/?v1\/rlreport\/?$/, "")
    .replace(/\/$/, "");

export class SatuSehatError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

// ------------------------------------------------------------------
// organization_id per kode RS (cache memori)
// Sumber utama: profil API Faskes (data.satuSehat.organizationId)
// Cadangan    : tabel satu_sehat_id (kode_baru_faskes -> organization_id)
// ------------------------------------------------------------------
const cacheOrg = new Map(); // kode -> { org, kedaluwarsa }

export const ambilOrganizationId = async (kodeRS) => {
  const kode = String(kodeRS);
  const c = cacheOrg.get(kode);
  if (c && c.kedaluwarsa > Date.now()) return c.org;

  let org = null;
  try {
    const profil = await ambilProfilRS(kode);
    org = profil && profil.satuSehat && profil.satuSehat.organizationId;
  } catch (error) {
    console.error(`[SatuSehat] profil API Faskes ${kode} gagal: ${error.message}`);
  }
  if (!org) {
    // hanya kolom organization_id (tabel ini juga berisi secret_key/client_id)
    const row = await satu_sehat_id.findOne({
      where: { kode_baru_faskes: kode },
      attributes: ["organization_id"],
    });
    org = row ? row.organization_id : null;
  }
  org = org ? String(org).trim() : null;
  if (org) cacheOrg.set(kode, { org, kedaluwarsa: Date.now() + TTL_ORG_MS });
  return org;
};

/**
 * GET ke SATUSEHAT: {SATUSEHAT_BASE_URL}{path} dengan parameter per RL,
 * mis. RL 3.3: {{base_url}}/rl33?month_year=YYYY-MM&ihs_organization=..
 * SATUSEHAT_BASE_URL dipakai apa adanya (contoh: https://…/fhir-sirs/v1/rlreport).
 * @returns {Promise<object|null>} isi `data` dari respons; null bila 404
 */
export const ambilSatuSehat = async (path, params) => {
  const base = String(process.env.SATUSEHAT_BASE_URL || "").replace(/\/$/, "");
  const apiKey = process.env.SATUSEHAT_API_KEY;
  if (!base || !apiKey) {
    throw new SatuSehatError("Konfigurasi SATUSEHAT (SATUSEHAT_BASE_URL / SATUSEHAT_API_KEY) belum diatur", 500);
  }
  try {
    const r = await axios.get(`${base}${path}`, {
      params,
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      timeout: TIMEOUT_MS,
    });
    return (r.data && r.data.data) || null;
  } catch (error) {
    if (error.response && error.response.status === 404) return null;
    const pesan =
      (error.response && error.response.data && error.response.data.message) ||
      (error.code === "ECONNABORTED" ? "SATUSEHAT tidak merespons (timeout)" : error.message);
    throw new SatuSehatError(`Gagal mengambil data SATUSEHAT: ${pesan}`, 502);
  }
};

/**
 * Ambil laporan RL dari SATUSEHAT.
 * @param {string} rl            mis. "rl32"
 * @param {string} bulanLaporan  "YYYY-MM"
 * @param {string} organizationId
 * @returns {Promise<object|null>} isi `data` dari respons; null bila 404 (tidak ada data)
 */
export const ambilLaporanRL = async (rl, bulanLaporan, organizationId) => {
  const base = baseUrl();
  const apiKey = process.env.SATUSEHAT_API_KEY;
  if (!base || !apiKey) {
    throw new SatuSehatError("Konfigurasi SATUSEHAT (SATUSEHAT_BASE_URL / SATUSEHAT_API_KEY) belum diatur", 500);
  }
  try {
    const r = await axios.get(`${base}/v1/rlreport/${encodeURIComponent(rl)}`, {
      params: { bulan_laporan: bulanLaporan, organization_id: organizationId },
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      timeout: TIMEOUT_MS,
    });
    return (r.data && r.data.data) || null;
  } catch (error) {
    if (error.response && error.response.status === 404) return null;
    const pesan =
      (error.response && error.response.data && error.response.data.message) ||
      (error.code === "ECONNABORTED" ? "SATUSEHAT tidak merespons (timeout)" : error.message);
    throw new SatuSehatError(`Gagal mengambil data SATUSEHAT: ${pesan}`, 502);
  }
};

/**
 * organization_id untuk banyak RS sekaligus (tampilan Dinkes/Kemenkes).
 * Sumber: daftar RS API Faskes yang sudah di-cache (WilayahRSService), sama
 * dengan sumber saat RS menyimpan. Yang tidak punya organization_id dilewati.
 * @param {string[]} kodeList
 * @returns {Promise<Map<string, string>>} kode RS -> organization_id
 */
export const ambilOrganizationIdBanyak = async (kodeList) => {
  const hasil = new Map();
  const info = await ambilInfoRS(kodeList);
  for (const kode of kodeList.map(String)) {
    const i = info.get(kode);
    const c = cacheOrg.get(kode);
    const org = (i && i.organization_id) || (c && c.kedaluwarsa > Date.now() ? c.org : null);
    if (org) hasil.set(kode, String(org));
  }
  return hasil;
};
