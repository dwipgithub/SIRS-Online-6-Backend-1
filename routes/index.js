import express from "express";

// Token Generate
import {
  getUser,
  showUser,
  insertUser,
  login,
  loginSSO,
  loginSSOAdmin,
  logout,
  changePassword,
} from "../controllers/UsersController.js";
import { verifyToken } from "../middleware/VerifyToken.js";
import { verifyCsrfToken } from "../middleware/VerifyCsrfToken.js";
import { refreshToken } from "../controllers/RefreshTokenController.js";

// Absensi
import { getAbsensi, getAbsensiNew, getStatusPelaporan } from "../controllers/AbsensiController.js";

//Punya Bibo Ganteng

import { getDataJenisPengunjung } from "../controllers/JenisPengunjungRLTigaTitikEmpatController.js";
import { getDataJenisKegiatanRLTigaTitikLima } from "../controllers/JenisKegiatanRLTigaTitikLimaController.js";
import { getDataJenisKegiatanRLTigaTitikEnam } from "../controllers/JenisKegiatanRLTigaTitikEnamController.js";
import { getDataJenisKegiatanRLTigaTitikTujuh } from "../controllers/JenisKegiatanRLTigaTitikTujuhController.js";

// RL3.3
import {
  getDataRLTigaTitikTiga,
  insertDataRLTigaTitikTiga,
  updateDataRLTigaTitikTiga,
  deleteDataRLTigaTitikTiga,
  getDataRLTigaTitikTigaDetails,
  getDataRLTigaTitikTigaById,
} from "../controllers/RLTigaTitikTigaController.js";

// RL 3.4
import {
  getDataRLTigaTitikEmpat,
  getRLTigaTitikEmpatById,
  insertDataRLTigaTitikEmpat,
  updateDataRLTigaTitikEmpat,
  deleteDataRLTigaTitikEmpat,
  getRLTigaTitikEmpatSatuSehatBaru,
  getPratinjauRLTigaTitikEmpatSatuSehat,
  simpanRLTigaTitikEmpatSatuSehat,
} from "../controllers/RLTigaTitikEmpatController.js";

// RL 3.5
import {
  getDataRLTigaTitikLima,
  getRLTigaTitikLimaById,
  insertDataRLTigaTitikLima,
  updateDataRLTigaTitikLima,
  deleteDataRLTigaTitikLima,
} from "../controllers/RLTigaTitikLimaController.js";

// RL 3.6
import {
  getDataRLTigaTitikEnam,
  getRLTigaTitikEnamById,
  insertDataRLTigaTitikEnam,
  updateDataRLTigaTitikEnam,
  deleteDataRLTigaTitikEnam,
} from "../controllers/RLTigaTitikEnamController.js";

// RL 3.7
import {
  getDataRLTigaTitikTujuh,
  getRLTigaTitikTujuhById,
  insertDataRLTigaTitikTujuh,
  updateDataRLTigaTitikTujuh,
  deleteDataRLTigaTitikTujuh,
} from "../controllers/RLTigaTitikTujuhController.js";

//Jenis Spesialisasi 3.10
import { getDataJenisSpesialisTigaTitikSepuluh } from "../controllers/JenisSpesialisTigaTitikSepuluhController.js";

// Rumah Sakit
import {
  showRumahSakit,
  getRumahSakit,
} from "../controllers/RumahSakitController.js";

// Jenis Pelayanan
import { getRLTigaTitikDuaJenisPelayanan } from "../controllers/RLTigaTitikDuaJenisPelayananController.js";

// Jenis Kegiatan 3.11
import { getDataJenisKegiatanRLTigaTitikSebelas } from "../controllers/JenisKegiatanRLTigaTitikSebelasController.js";

// Jenis Spesialisasi 3.12
import { getDataSpesialisasiRLTigaTitikDuaBelas } from "../controllers/RLTigaTitikDuaBelasSpesialisasiController.js";

//ICD
import {
  getIcdRanap,
  getIcdRanapbyId,
  getIcdRanapbySearch,
} from "../controllers/ICDController.js";

//Jenis Pemeriksaan RL 3.8
import {
  getDataPemeriksaanRlTigaTitikDelapan,
  getDataPemeriksaanDetailRlTigaTitikDelapan,
} from "../controllers/RLTigaTitikDelapanPemeriksaanController.js";

//Jenis Kegiatan RL 3.14
import { getDataJenisKegiatanRLTigaTitikEmpatBelas } from "../controllers/RLTigaTitikEmpatBelasJenisKegiatanController.js";

//Jenis Pelayanan 3.3
import { getDataJenisPelayananTigaTitikTiga } from "../controllers/JenisPelayananTigaTitikTigaController.js";

//Golongan Obat RL 3.17
import { getGolonganObatRLTigaTitikTujuhBelas } from "../controllers/RLTigaTitikTujuhBelasGolonganObatController.js";

//Golongan Obat RL 3.18
import { getGolonganObatRLTigaTitikDelapanBelas } from "../controllers/RLTigaTitikDelapanBelasGolonganObatController.js";

// Golongan Obat 3.19
import { getDataGolonganObatTigaTitikSembilanBelas } from "../controllers/GolonganObatTigaTitikSembilanBelasController.js";

// MASTER 3.13
import {
  getDataJenisTindakanRLTigaTitikTigaBelas,
  getDataJenisTindakanHeaderRLTigaTitikTigaBelas,
} from "../controllers/RLTigaTitikTigaBelasJenisTindakanController.js";

// MASTER 5.1
import {
  getDataIcdRLLimaTitikSatu,
  getIcdRajalbySearch,
  getIcdRajalbyId,
} from "../controllers/IcdRLLimaTitikSatuController.js";

// Provinsi
import {
  getProvinsi,
  showProvinsi,
} from "../controllers/ProvinsiController.js";

// KabKota
import { getKabKota, showKabKota } from "../controllers/KabKotaController.js";

// RL 3.1
import {
  getRLTigaTitikSatu,
  showRLTigaTitikSatu,
} from "../controllers/RLTigaTitikSatuController.js";

// RL 3.2
import {
  getRLTigaTitikDua,
  showRLTigaTitikDua,
  insertRLTigaTitikDua,
  deleteRLTigaTitikDua,
  updateRLTigaTitikDua,
  downloadExcelRLTigaTitikDua,
  getRLTigaTitikDuaSatuSehat,
  getPratinjauRLTigaTitikDuaSatuSehat,
  simpanRLTigaTitikDuaSatuSehat,
} from "../controllers/RLTigaTitikDuaController.js";

//Jenis Kegiatan RL 3.9
import { getDataJenisKegiatanTigaTitikSembilan } from "../controllers/RLTigaTitikSembilanJenisKegiatanController.js";

//Jenis Kegiatan 3.15
import { getDataJenisKegiatanTigaTitikLimaBelas } from "../controllers/JenisKegiatanTigaTitikLimaBelasController.js";

// RL 3.16 Metoda
import { getDataJenisPelayananKeluargaBerencana } from "../controllers/RLTigaTitikEnamBelasMetodaController.js";

// RL 3.9 baru
import {
  getRLTigaTitikSembilan,
  showRLTigaTitikSembilan,
  insertRLTigaTitikSembilan,
  deleteRLTigaTitikSembilan,
  updateRLTigaTitikSembilan,
} from "../controllers/RLTigaTitikSembilanController.js";

//RL3.10
import {
  getDataRLTigaTitikSepuluh,
  insertDataRLTigaTitikSepuluh,
  updateDataRLTigaTitikSepuluh,
  deleteDataRLTigaTitikSepuluh,
  getDataRLTigaTitikSepuluhDetails,
  getDataRLTigaTitikSepuluhById,
} from "../controllers/RLTigaTitikSepuluhController.js";

// RL 3.11
import {
  insertDataRLTigaTitikSebelas,
  getDataRLTigaTitikSebelas,
  getDataRLTigaTitikSebelasDetail,
  getRLTigaTitikSebelas,
  showRLTigaTitikSebelas,
  getRLTigaTitikSebelasById,
  updateDataRLTigaTitikSebelas,
  deleteDataRLTigaTitikSebelas,
} from "../controllers/RLTigaTitikSebelasController.js";

// RL 3.12
import {
  insertDataRLTigaTitikDuaBelas,
  getDataRLTigaTitikDuaBelas,
  getRLTigaTitikDuaBelasById,
  updateDataRLTigaTitikDuaBelas,
  deleteDataRLTigaTitikDuaBelas,
  getRLTigaTitikDuaBelas,
  showRLTigaTitikDuaBelas,
} from "../controllers/RLTigaTitikDuaBelasController.js";

// RL3.15
import {
  getDataRLTigaTitikLimaBelas,
  insertDataRLTigaTitikLimaBelas,
  updateDataRLTigaTitikLimaBelas,
  deleteDataRLTigaTitikLimaBelas,
  getDataRLTigaTitikLimaBelasDetails,
  getDataRLTigaTitikLimaBelasById,
} from "../controllers/RLTigaTitikLimaBelasController.js";

// RL 3.16
import {
  insertDataRLTigaTitikEnamBelas,
  getDataRLTigaTitikEnamBelas,
  getRLTigaTitikEnamBelasById,
  getRLTigaTitikEnamBelas,
  showRLTigaTitikEnamBelas,
  updateDataRLTigaTitikEnamBelas,
  deleteDataRLTigaTitikEnamBelas,
} from "../controllers/RLTigaTitikEnamBelasController.js";

// RL 3.17 baru
import {
  getRLTigaTitikTujuhBelas,
  showRLTigaTitikTujuhBelas,
  insertDataRLTigaTitikTujuhBelas,
  deleteRLTigaTitikTujuhBelas,
  updateRLTigaTitikTujuhBelas,
} from "../controllers/RLTigaTitikTujuhBelasController.js";

// RL 3.18 baru
import {
  getRLTigaTitikDelapanBelas,
  showRLTigaTitikDelapanBelas,
  insertDataRLTigaTitikDelapanBelas,
  deleteRLTigaTitikDelapanBelas,
  updateRLTigaTitikDelapanBelas,
} from "../controllers/RLTigaTitikDelapanBelasController.js";

//RL3.19
import {
  getDataRLTigaTitikSembilanBelas,
  insertDataRLTigaTitikSembilanBelas,
  updateDataRLTigaTitikSembilanBelas,
  deleteDataRLTigaTitikSembilanBelas,
  getDataRLTigaTitikSembilanBelasDetails,
  getDataRLTigaTitikSembilanBelasById,
} from "../controllers/RLTigaTitikSembilanBelasController.js";

// RL 3.8
import {
  deleteDataRLTigaTitikDelapan,
  getDataRLTigaTitikDelapan,
  getDataRLTigaTitikDelapanById,
  getDataRLTigaTitikDelapanDetailPemeriksaan,
  insertDataRLTigaTitikDelapan,
  updateDataRLTigaTitikDelapan,
} from "../controllers/RLTigaTitikDelapanController.js";

// RL 4.1
import {
  deleteDataRLEmpatTitikSatu,
  getDataRLEmpatTitikSatu,
  getDataRLEmpatTitikSatuById,
  // getRLEmpatTitikDua,
  // getRLEmpatTitikTiga,
  insertDataRLEmpatTitikSatu,
  updateDataRLEmpatTitikSatu,
} from "../controllers/RLEmpatTitikSatuController.js";

// RL 4.2
import { getRLEmpatTitikDua } from "../controllers/RLEmpatTitikDuaController.js";

// RL 4.3
import { getRLEmpatTitikTiga } from "../controllers/RLEmpatTitikTigaController.js";

// RL 3.13 NEW
import {
  insertDataRLTigaTitikTigaBelas,
  getDataRLTigaTitikTigaBelas,
  getRLTigaTitikTigaBelasById,
  getRLTigaTitikTigaBelas,
  showRLTigaTitikTigaBelas,
  updateDataRLTigaTitikTigaBelas,
  deleteDataRLTigaTitikTigaBelas,
} from "../controllers/RLTigaTitikTigaBelasController.js";

// RL 5.1
import {
  deleteDataRLLimaTitikSatu,
  getDataRLLimaTitikSatu,
  getDataRLLimaTitikSatuById,
  insertdataRLLimaTitikSatu,
  updateDataRLLimaTitikSatu,
} from "../controllers/RLLimaTitikSatuController.js";

// RL 3.14
import {
  deleteDataRLTigaTitikEmpatBelas,
  getDataRLTigaTitikEmpatBelasById,
  getDataRLTigaTitikEmpatBelasDetailKegiatan,
  insertDataRLTigaTitikEmpatBelas,
  updateDataRLTigaTitikEmpatBelas,
} from "../controllers/RLTigaTitikEmpatBelasController.js";

// RL 5.2
import { getRLLimaTitikDua } from "../controllers/RLLimaTitikDuaController.js";

// RL 5.3
import { getRLLimatitikTiga } from "../controllers/RLLimaTitikTigaController.js";

// Absensi

import { insertValidasi } from "../controllers/ValidasiController.js";

import { getStatusSatset } from "../controllers/StatusSatset.js";
import { getTabMenuRL } from "../controllers/TabMenuRLController.js";

// Akses berdasarkan peran & wilayah (lihat config/peran.js, middleware/AksesRL.js)
import { PERAN } from "../config/peran.js";
import {
  hanyaPeran,
  cekWilayahRS,
  cekAksesData,
  aksesWilayahRS,
  MAKS_RS_EXCEL,
} from "../middleware/AksesRL.js";
import { rlTigaTitikDuaDetail } from "../models/RLTigaTitikDuaModel.js";
import {
  getRLEmpatTitikSatuSatuSehat,
  getPratinjauRLEmpatTitikSatuSatuSehat,
  getHalamanDraftRLEmpatTitikSatu,
  simpanRLEmpatTitikSatuSatuSehat,
} from "../controllers/RLEmpatTitikSatuSatuSehatController.js";
import {
  getRLLimaTitikSatuSatuSehat,
  getPratinjauRLLimaTitikSatuSatuSehat,
  getHalamanDraftRLLimaTitikSatu,
  simpanRLLimaTitikSatuSatuSehat,
} from "../controllers/RLLimaTitikSatuSatuSehatController.js";
// Pencari pemilik data (rs_id) per RL untuk cekAksesData pada endpoint ber-:id
import { cariRsIdRL31 } from "../controllers/RLTigaTitikSatuController.js";
import {
  cariRsIdRL33,
  getRLTigaTitikTigaSatuSehat,
  getPratinjauRLTigaTitikTigaSatuSehat,
  simpanRLTigaTitikTigaSatuSehat,
} from "../controllers/RLTigaTitikTigaController.js";
import { cariRsIdRL34 } from "../controllers/RLTigaTitikEmpatController.js";
import {
  cariRsIdRL35,
  getRLTigaTitikLimaSatuSehat,
  getPratinjauRLTigaTitikLimaSatuSehat,
  simpanRLTigaTitikLimaSatuSehat,
} from "../controllers/RLTigaTitikLimaController.js";
import {
  cariRsIdRLTigaTitikEnam,
  getRLTigaTitikEnamSatuSehat,
  getPratinjauRLTigaTitikEnamSatuSehat,
  simpanRLTigaTitikEnamSatuSehat,
} from "../controllers/RLTigaTitikEnamController.js";
import {
  cariRsIdRLTigaTitikTujuh,
  getRLTigaTitikTujuhSatuSehat,
  getPratinjauRLTigaTitikTujuhSatuSehat,
  simpanRLTigaTitikTujuhSatuSehat,
} from "../controllers/RLTigaTitikTujuhController.js";
import {
  cariRsIdRLTigaTitikDelapan,
  getRLTigaTitikDelapanSatuSehat,
  getPratinjauRLTigaTitikDelapanSatuSehat,
  simpanRLTigaTitikDelapanSatuSehat,
} from "../controllers/RLTigaTitikDelapanController.js";
import {
  cariRsIdRLTigaTitikSembilan,
  getRLTigaTitikSembilanSatuSehat,
  getPratinjauRLTigaTitikSembilanSatuSehat,
  simpanRLTigaTitikSembilanSatuSehat,
} from "../controllers/RLTigaTitikSembilanController.js";
import {
  cariRsIdRLTigaTitikSepuluh,
  getRLTigaTitikSepuluhSatuSehat,
  getPratinjauRLTigaTitikSepuluhSatuSehat,
  simpanRLTigaTitikSepuluhSatuSehat,
} from "../controllers/RLTigaTitikSepuluhController.js";
import {
  cariRsIdRLTigaTitikSebelas,
  getRLTigaTitikSebelasSatuSehat,
  getPratinjauRLTigaTitikSebelasSatuSehat,
  simpanRLTigaTitikSebelasSatuSehat,
} from "../controllers/RLTigaTitikSebelasController.js";
import {
  cariRsIdRLTigaTitikDuaBelas,
  getRLTigaTitikDuaBelasSatuSehat,
  getPratinjauRLTigaTitikDuaBelasSatuSehat,
  simpanRLTigaTitikDuaBelasSatuSehat,
} from "../controllers/RLTigaTitikDuaBelasController.js";
import { cariRsIdRLTigaTitikTigaBelas } from "../controllers/RLTigaTitikTigaBelasController.js";
import { cariRsIdRLTigaTitikEmpatBelas } from "../controllers/RLTigaTitikEmpatBelasController.js";
import { cariRsIdRLTigaTitikLimaBelas } from "../controllers/RLTigaTitikLimaBelasController.js";
import { cariRsIdRLTigaTitikEnamBelas } from "../controllers/RLTigaTitikEnamBelasController.js";
import { cariRsIdRLTigaTitikTujuhBelas } from "../controllers/RLTigaTitikTujuhBelasController.js";
import { cariRsIdRLTigaTitikDelapanBelas } from "../controllers/RLTigaTitikDelapanBelasController.js";
import { cariRsIdRLTigaTitikSembilanBelas } from "../controllers/RLTigaTitikSembilanBelasController.js";

const router = express.Router();

// Validasi
router.post("/apisirs6v2/validasi", verifyToken, insertValidasi);

// Token
router.post("/apisirs6v2/login", login);
router.delete("/apisirs6v2/logout", verifyCsrfToken, logout);
router.get("/apisirs6v2/token", refreshToken);

router.get("/apisirs6v2/login", loginSSO);
router.get("/apisirs6v2/loginadmin", loginSSOAdmin);

// Absensi
// router.get("/apisirs6v2/absensi", verifyToken, getAbsensi);
router.get("/apisirs6v2/absensi", verifyToken, getAbsensiNew);
// Status pelaporan untuk Beranda (RS: milik sendiri, lainnya: ringkasan wilayah)
router.get("/apisirs6v2/absensi/status", verifyToken, getStatusPelaporan);

// User
router.get("/apisirs/users", verifyToken, getUser);
router.get("/apisirs/users/:id", verifyToken, showUser);
router.post("/apisirs/users", verifyToken, insertUser);
router.patch("/apisirs/users/:id/admin", verifyToken, changePassword);

// Rumah Sakit
router.get("/apisirs6v2/rumahsakit/:id", verifyToken, showRumahSakit);
router.get("/apisirs6v2/rumahsakit", verifyToken, getRumahSakit);

// Provinsi
router.get("/apisirs6v2/provinsi", verifyToken, getProvinsi);
router.get("/apisirs6v2/provinsi/:id", verifyToken, showProvinsi);

// KabKota
router.get("/apisirs6v2/kabkota", verifyToken, getKabKota);
router.get("/apisirs6v2/kabkota/:id", verifyToken, showKabKota);

router.get("/apisirs6v2/status-satset", verifyToken, getStatusSatset);
router.get("/apisirs6v2/tab-menu-rl", verifyToken, getTabMenuRL);

// RL 3.1
router.get("/apisirs6v2/rltigatitiksatu", verifyToken,
  cekWilayahRS, getRLTigaTitikSatu);
router.get("/apisirs6v2/rltigatitiksatu/:id", verifyToken,
  cekAksesData(cariRsIdRL31), showRLTigaTitikSatu);

// RL 3.2
// Lihat data : semua peran, dibatasi wilayah (RS sendiri / kab-kota / provinsi / semua)
// Tambah/ubah/hapus : hanya Rumah Sakit, dan hanya data miliknya sendiri
const cariRsIdRL32 = async (id) => {
  const row = await rlTigaTitikDuaDetail.findByPk(id, { attributes: ["rs_id"] });
  return row ? row.rs_id : null;
};
router.post(
  "/apisirs6v2/rltigatitikdua",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  insertRLTigaTitikDua
);
router.get(
  "/apisirs6v2/rltigatitikdua",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikDua
);
// Tab SATUSEHAT (aturan sama dengan tab SIRS):
//   GET  .../rltigatitikduasatusehat           data tersimpan (RS sendiri / RS di wilayah)
//   pratinjau & simpan hanya akun RS, data RS sendiri
//   GET  .../rltigatitikduasatusehat/pratinjau tarik SATUSEHAT (tidak disimpan)
//   POST .../rltigatitikduasatusehat           simpan pratinjau bersegel
router.get(
  "/apisirs6v2/rltigatitikduasatusehat",
  verifyToken,
  cekWilayahRS, // RS: data sendiri; Dinkes/Kemenkes: RS di wilayahnya (baca saja)
  getRLTigaTitikDuaSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitikduasatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikDuaSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitikduasatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikDuaSatuSehat
);
// Excel harus didaftarkan SEBELUM "/:id" agar tidak dianggap id
router.get(
  "/apisirs6v2/rltigatitikdua/excel",
  verifyToken,
  aksesWilayahRS({ maks: MAKS_RS_EXCEL }),
  downloadExcelRLTigaTitikDua
);
router.delete(
  "/apisirs6v2/rltigatitikdua/:id",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  deleteRLTigaTitikDua
);
router.get(
  "/apisirs6v2/rltigatitikdua/:id",
  verifyToken,
  cekAksesData(cariRsIdRL32),
  showRLTigaTitikDua
);
router.patch(
  "/apisirs6v2/rltigatitikdua/:id",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  updateRLTigaTitikDua
);

// RL 3.3
router.post(
  "/apisirs6v2/rltigatitiktiga",
  verifyToken,
  insertDataRLTigaTitikTiga
);
// RL 3.3 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitiktigasatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikTigaSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiktigasatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikTigaSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitiktigasatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikTigaSatuSehat
);
router.get("/apisirs6v2/rltigatitiktiga", verifyToken,
  cekWilayahRS, getDataRLTigaTitikTiga);
router.delete(
  "/apisirs6v2/rltigatitiktiga/:id",
  verifyToken,
  cekAksesData(cariRsIdRL33),
  deleteDataRLTigaTitikTiga
);
router.get(
  "/apisirs6v2/rltigatitiktigadetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRL33),
  getDataRLTigaTitikTigaById
);
router.get(
  "/apisirs6v2/cekrltigatitiktigadetail/",
  verifyToken,
  getDataRLTigaTitikTigaDetails
);
router.patch(
  "/apisirs6v2/rltigatitiktigadetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRL33),
  updateDataRLTigaTitikTiga
);

// Jenis Pelayanan RL 3.2
router.get(
  "/apisirs6v2/rltigatitikduajenispelayanan",
  verifyToken,
  getRLTigaTitikDuaJenisPelayanan
);

// Jenis Pelayanan 3.3
router.get(
  "/apisirs6v2/jenispelayanantigatitiktiga",
  verifyToken,
  getDataJenisPelayananTigaTitikTiga
);

// Jenis Pengunjung
router.get("/apisirs6v2/jenispengunjung", verifyToken, getDataJenisPengunjung);

// RL 3.4
router.post(
  "/apisirs6v2/rltigatitikempat",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikEmpat
);
router.get(
  "/apisirs6v2/rltigatitikempat",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikEmpat
);
router.get(
  "/apisirs6v2/rltigatitikempatdetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRL34),
  getRLTigaTitikEmpatById
);
router.delete(
  "/apisirs6v2/rltigatitikempat/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRL34),
  deleteDataRLTigaTitikEmpat
);
router.patch(
  "/apisirs6v2/rltigatitikempatdetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRL34),
  updateDataRLTigaTitikEmpat
);

// RL 3.4 tab SATUSEHAT (aturan sama dengan RL 3.2/3.3; lihat services/SatuSehatRL.js).
// Menggantikan endpoint lama yang menerima baseUrl/apiKey dari query.
router.get(
  "/apisirs6v2/rltigatitikempatsatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikEmpatSatuSehatBaru
);
router.get(
  "/apisirs6v2/rltigatitikempatsatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikEmpatSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitikempatsatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikEmpatSatuSehat
);

// Jenis Kegiatan
router.get(
  "/apisirs6v2/jeniskegiatanrltigatitiklima",
  verifyToken,
  getDataJenisKegiatanRLTigaTitikLima
);

// RL 3.5
router.post(
  "/apisirs6v2/rltigatitiklima",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikLima
);
// RL 3.5 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitiklimasatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikLimaSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiklimasatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikLimaSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitiklimasatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikLimaSatuSehat
);
router.get("/apisirs6v2/rltigatitiklima", verifyToken,
  cekWilayahRS, getDataRLTigaTitikLima);
router.get(
  "/apisirs6v2/rltigatitiklimadetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRL35),
  getRLTigaTitikLimaById
);
router.delete(
  "/apisirs6v2/rltigatitiklima/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRL35),
  deleteDataRLTigaTitikLima
);
router.patch(
  "/apisirs6v2/rltigatitiklimadetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRL35),
  updateDataRLTigaTitikLima
);

// Jenis Kegiatan
router.get(
  "/apisirs6v2/jeniskegiatanrltigatitikenam",
  verifyToken,
  getDataJenisKegiatanRLTigaTitikEnam
);

// RL 3.6
router.post(
  "/apisirs6v2/rltigatitikenam",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikEnam
);
// RL 3.6 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitikenamsatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikEnamSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitikenamsatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikEnamSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitikenamsatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikEnamSatuSehat
);
router.get("/apisirs6v2/rltigatitikenam", verifyToken,
  cekWilayahRS, getDataRLTigaTitikEnam);
router.get(
  "/apisirs6v2/rltigatitikenamdetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEnam),
  getRLTigaTitikEnamById
);
router.delete(
  "/apisirs6v2/rltigatitikenam/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEnam),
  deleteDataRLTigaTitikEnam
);
router.patch(
  "/apisirs6v2/rltigatitikenamdetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEnam),
  updateDataRLTigaTitikEnam
);

// Jenis Kegiatan
router.get(
  "/apisirs6v2/jeniskegiatanrltigatitiktujuh",
  verifyToken,
  getDataJenisKegiatanRLTigaTitikTujuh
);

// RL 3.7
router.post(
  "/apisirs6v2/rltigatitiktujuh",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikTujuh
);
// RL 3.7 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitiktujuhsatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikTujuhSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiktujuhsatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikTujuhSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitiktujuhsatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikTujuhSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiktujuh",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikTujuh
);
router.get(
  "/apisirs6v2/rltigatitiktujuhdetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTujuh),
  getRLTigaTitikTujuhById
);
router.delete(
  "/apisirs6v2/rltigatitiktujuh/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTujuh),
  deleteDataRLTigaTitikTujuh
);
router.patch(
  "/apisirs6v2/rltigatitiktujuhdetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTujuh),
  updateDataRLTigaTitikTujuh
);

//Jenis Pemeriksaan RL3.8
router.get(
  "/apisirs6v2/rltigatitikdelapanpemeriksaan",
  verifyToken,
  getDataPemeriksaanRlTigaTitikDelapan
);
router.get(
  "/apisirs6v2/rltigatitikdelapanpemeriksaandetail",
  verifyToken,
  getDataPemeriksaanDetailRlTigaTitikDelapan
);

// Jenis Kegiatan RL 3.9
router.get(
  "/apisirs6v2/rltigatitiksembilanjeniskegiatan",
  verifyToken,
  getDataJenisKegiatanTigaTitikSembilan
);

// Jenis Spesialisasi 3.10
router.get(
  "/apisirs6v2/jenisspesialistigatitiksepuluh",
  verifyToken,
  getDataJenisSpesialisTigaTitikSepuluh
);

// Jenis Kegiatan RL 3.11
router.get(
  "/apisirs6v2/jeniskegiatanrltigatitiksebelas",
  verifyToken,
  getDataJenisKegiatanRLTigaTitikSebelas
);

// JENIS TINDAKAN RL 3.13
router.get(
  "/apisirs6v2/jenistindakanrltigatitiktigabelas",
  verifyToken,
  getDataJenisTindakanRLTigaTitikTigaBelas
);

// JENIS TINDAKAN HEADER RL 3.13
router.get(
  "/apisirs6v2/jenistindakanheaderrltigatitiktigabelas",
  verifyToken,
  getDataJenisTindakanHeaderRLTigaTitikTigaBelas
);

// Golongan Obat 3.17
router.get(
  "/apisirs6v2/rltigatitiktujuhbelasgolonganobat",
  verifyToken,
  getGolonganObatRLTigaTitikTujuhBelas
);

// Golongan Obat 3.18
router.get(
  "/apisirs6v2/rltigatitikdelapanbelasgolonganobat",
  verifyToken,
  getGolonganObatRLTigaTitikDelapanBelas
);

// Golongan Obat 3.19 new
router.get(
  "/apisirs6v2/golonganobattigatitiksembilanbelas",
  verifyToken,
  getDataGolonganObatTigaTitikSembilanBelas
);

// Spesialisasi RL 3.12
router.get(
  "/apisirs6v2/spesialisasirltigatitikduabelas",
  verifyToken,
  getDataSpesialisasiRLTigaTitikDuaBelas
);

// jenis kegiatan RL 314
router.get(
  "/apisirs6v2/rltigatitikempatbelasjeniskegiatan",
  verifyToken,
  getDataJenisKegiatanRLTigaTitikEmpatBelas
);

// Jenis Kegiatan 3.15
router.get(
  "/apisirs6v2/jeniskegiatantigatitiklimabelas",
  verifyToken,
  getDataJenisKegiatanTigaTitikLimaBelas
);

// ICD RL 4
router.get("/apisirs6v2/icd/rawat_inap", verifyToken, getIcdRanap);
router.get("/apisirs6v2/icd/rawat_inap/find", verifyToken, getIcdRanapbySearch);
router.get("/apisirs6v2/icd/rawat_inap/id", verifyToken, getIcdRanapbyId);

// RL 3.8
router.post(
  "/apisirs6v2/rltigatitikdelapan",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikDelapan
);
// RL 3.8 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitikdelapansatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikDelapanSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitikdelapansatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikDelapanSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitikdelapansatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikDelapanSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitikdelapan",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikDelapanDetailPemeriksaan
);
router.get(
  "/apisirs6v2/rltigatitikdelapan/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDelapan),
  getDataRLTigaTitikDelapanById
);
router.delete(
  "/apisirs6v2/rltigatitikdelapan/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDelapan),
  deleteDataRLTigaTitikDelapan
);
router.patch(
  "/apisirs6v2/rltigatitikdelapan/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDelapan),
  updateDataRLTigaTitikDelapan
);

// RL 3.9 Baru
router.post(
  "/apisirs6v2/rltigatitiksembilan",
  verifyCsrfToken,
  verifyToken,
  insertRLTigaTitikSembilan
);
// RL 3.9 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitiksembilansatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikSembilanSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiksembilansatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikSembilanSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitiksembilansatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikSembilanSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiksembilan",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikSembilan
);
router.delete(
  "/apisirs6v2/rltigatitiksembilan/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSembilan),
  deleteRLTigaTitikSembilan
);
router.get(
  "/apisirs6v2/rltigatitiksembilan/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSembilan),
  showRLTigaTitikSembilan
);
router.patch(
  "/apisirs6v2/rltigatitiksembilan/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSembilan),
  updateRLTigaTitikSembilan
);

// RL 3.10
// RL 3.10 tab SATUSEHAT (aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitiksepuluhsatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikSepuluhSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiksepuluhsatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikSepuluhSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitiksepuluhsatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikSepuluhSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiksepuluh",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikSepuluh
);
router.post(
  "/apisirs6v2/rltigatitiksepuluh",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikSepuluh
);
router.delete(
  "/apisirs6v2/rltigatitiksepuluh/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSepuluh),
  deleteDataRLTigaTitikSepuluh
);
router.get(
  "/apisirs6v2/rltigatitiksepuluhdetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSepuluh),
  getDataRLTigaTitikSepuluhById
);
router.patch(
  "/apisirs6v2/rltigatitiksepuluhdetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSepuluh),
  updateDataRLTigaTitikSepuluh
);

// RL 3.11
router.post(
  "/apisirs6v2/rltigatitiksebelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikSebelas
);
// RL 3.11 tab SATUSEHAT (tahunan; aturan sama dengan RL 3.2; lihat services/SatuSehatRL.js)
router.get(
  "/apisirs6v2/rltigatitiksebelassatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikSebelasSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiksebelassatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikSebelasSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitiksebelassatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikSebelasSatuSehat
);

// RL 3.12 tab SATUSEHAT
router.get(
  "/apisirs6v2/rltigatitikduabelassatusehat",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikDuaBelasSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitikduabelassatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLTigaTitikDuaBelasSatuSehat
);
router.post(
  "/apisirs6v2/rltigatitikduabelassatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLTigaTitikDuaBelasSatuSehat
);
router.get(
  "/apisirs6v2/rltigatitiksebelas",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikSebelas
);
router.get(
  "/apisirs6v2/rltigatitiksebelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSebelas),
  showRLTigaTitikSebelas
);
router.patch(
  "/apisirs6v2/rltigatitiksebelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSebelas),
  updateDataRLTigaTitikSebelas
);
router.delete(
  "/apisirs6v2/rltigatitiksebelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSebelas),
  deleteDataRLTigaTitikSebelas
);

// RL 3.12
router.post(
  "/apisirs6v2/rltigatitikduabelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikDuaBelas
);
router.get(
  "/apisirs6v2/rltigatitikduabelas",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikDuaBelas
);
router.get(
  "/apisirs6v2/rltigatitikduabelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDuaBelas),
  showRLTigaTitikDuaBelas
);
router.patch(
  "/apisirs6v2/rltigatitikduabelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDuaBelas),
  updateDataRLTigaTitikDuaBelas
);
router.delete(
  "/apisirs6v2/rltigatitikduabelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDuaBelas),
  deleteDataRLTigaTitikDuaBelas
);

// RL 3.13
router.post(
  "/apisirs6v2/rltigatitiktigabelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikTigaBelas
);

router.get(
  "/apisirs6v2/rltigatitiktigabelas/",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikTigaBelas
);

router.get(
  "/apisirs6v2/rltigatitiktigabelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTigaBelas),
  showRLTigaTitikTigaBelas
);

router.patch(
  "/apisirs6v2/rltigatitiktigabelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTigaBelas),
  updateDataRLTigaTitikTigaBelas
);

router.delete(
  "/apisirs6v2/rltigatitiktigabelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTigaBelas),
  deleteDataRLTigaTitikTigaBelas
);

// RL 3.14
router.post(
  "/apisirs6v2/rltigatitikempatbelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikEmpatBelas
);
router.get(
  "/apisirs6v2/rltigatitikempatbelas",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikEmpatBelasDetailKegiatan
);
router.get(
  "/apisirs6v2/rltigatitikempatbelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEmpatBelas),
  getDataRLTigaTitikEmpatBelasById
);
router.delete(
  "/apisirs6v2/rltigatitikempatbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEmpatBelas),
  deleteDataRLTigaTitikEmpatBelas
);
router.patch(
  "/apisirs6v2/rltigatitikempatbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEmpatBelas),
  updateDataRLTigaTitikEmpatBelas
);

// RL 3.15
router.get(
  "/apisirs6v2/rltigatitiklimabelas",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikLimaBelas
);
router.post(
  "/apisirs6v2/rltigatitiklimabelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikLimaBelas
);
router.delete(
  "/apisirs6v2/rltigatitiklimabelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikLimaBelas),
  deleteDataRLTigaTitikLimaBelas
);
router.get(
  "/apisirs6v2/rltigatitiklimabelasdetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikLimaBelas),
  getDataRLTigaTitikLimaBelasById
);
// router.get(
//   "/apisirs6v2/rltigatitiklimabelasdetail/:id",
//   verifyToken,
//   getDataRLTigaTitikLimaBelasDetails
// );
router.patch(
  "/apisirs6v2/rltigatitiklimabelasdetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikLimaBelas),
  updateDataRLTigaTitikLimaBelas
);

// RL 3.16
router.get(
  "/apisirs6v2/rltigatitikenambelasjenispelayanankeluargaberencana",
  verifyToken,
  getDataJenisPelayananKeluargaBerencana
);

router.post(
  "/apisirs6v2/rltigatitikenambelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikEnamBelas
);

router.get(
  "/apisirs6v2/rltigatitikenambelas/",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikEnamBelas
);

router.get(
  "/apisirs6v2/rltigatitikenambelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEnamBelas),
  showRLTigaTitikEnamBelas
);

router.patch(
  "/apisirs6v2/rltigatitikenambelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEnamBelas),
  updateDataRLTigaTitikEnamBelas
);

router.delete(
  "/apisirs6v2/rltigatitikenambelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikEnamBelas),
  deleteDataRLTigaTitikEnamBelas
);

// RL 3.17
router.post(
  "/apisirs6v2/rltigatitiktujuhbelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikTujuhBelas
);
router.get(
  "/apisirs6v2/rltigatitiktujuhbelas",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikTujuhBelas
);
router.delete(
  "/apisirs6v2/rltigatitiktujuhbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTujuhBelas),
  deleteRLTigaTitikTujuhBelas
);
router.get(
  "/apisirs6v2/rltigatitiktujuhbelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTujuhBelas),
  showRLTigaTitikTujuhBelas
);
router.patch(
  "/apisirs6v2/rltigatitiktujuhbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikTujuhBelas),
  updateRLTigaTitikTujuhBelas
);

// RL 3.18
router.post(
  "/apisirs6v2/rltigatitikdelapanbelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikDelapanBelas
);
router.get(
  "/apisirs6v2/rltigatitikdelapanbelas",
  verifyToken,
  cekWilayahRS,
  getRLTigaTitikDelapanBelas
);
router.delete(
  "/apisirs6v2/rltigatitikdelapanbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDelapanBelas),
  deleteRLTigaTitikDelapanBelas
);
router.get(
  "/apisirs6v2/rltigatitikdelapanbelas/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDelapanBelas),
  showRLTigaTitikDelapanBelas
);
router.patch(
  "/apisirs6v2/rltigatitikdelapanbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikDelapanBelas),
  updateRLTigaTitikDelapanBelas
);

// RL 3.19 new
router.post(
  "/apisirs6v2/rltigatitiksembilanbelas",
  verifyCsrfToken,
  verifyToken,
  insertDataRLTigaTitikSembilanBelas
);
router.get(
  "/apisirs6v2/rltigatitiksembilanbelas",
  verifyToken,
  cekWilayahRS,
  getDataRLTigaTitikSembilanBelas
);
router.delete(
  "/apisirs6v2/rltigatitiksembilanbelas/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSembilanBelas),
  deleteDataRLTigaTitikSembilanBelas
);
router.get(
  "/apisirs6v2/rltigatitiksembilanbelasdetail/:id",
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSembilanBelas),
  getDataRLTigaTitikSembilanBelasById
);
router.get(
  "/apisirs6v2/cekrltigatitiksembilanbelasdetail/",
  verifyToken,
  getDataRLTigaTitikSembilanBelasDetails
);
router.patch(
  "/apisirs6v2/rltigatitiksembilanbelasdetail/:id",
  verifyCsrfToken,
  verifyToken,
  cekAksesData(cariRsIdRLTigaTitikSembilanBelas),
  updateDataRLTigaTitikSembilanBelas
);

// RL 4.1
// RL 4.1 tab SATUSEHAT (data besar: draft di memori server, rekap wilayah untuk Dinkes)
router.get(
  "/apisirs6v2/rlempattitiksatusatusehat",
  verifyToken,
  cekWilayahRS,
  getRLEmpatTitikSatuSatuSehat
);
router.get(
  "/apisirs6v2/rlempattitiksatusatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLEmpatTitikSatuSatuSehat
);
router.get(
  "/apisirs6v2/rlempattitiksatusatusehat/pratinjau/:draft",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getHalamanDraftRLEmpatTitikSatu
);
router.post(
  "/apisirs6v2/rlempattitiksatusatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLEmpatTitikSatuSatuSehat
);
router.post(
  "/apisirs6v2/rlempattitiksatu",
  verifyCsrfToken,
  verifyToken,
  insertDataRLEmpatTitikSatu
);
router.get(
  "/apisirs6v2/rlempattitiksatu",
  verifyToken,
  getDataRLEmpatTitikSatu
);
router.delete(
  "/apisirs6v2/rlempattitiksatu/:id",
  verifyCsrfToken,
  verifyToken,
  deleteDataRLEmpatTitikSatu
);
router.get(
  "/apisirs6v2/rlempattitiksatu/:id",
  verifyToken,
  getDataRLEmpatTitikSatuById
);
router.patch(
  "/apisirs6v2/rlempattitiksatu/:id",
  verifyCsrfToken,
  verifyToken,
  updateDataRLEmpatTitikSatu
);

// RL 4.2
router.get("/apisirs6v2/rlempattitikdua", verifyToken, getRLEmpatTitikDua);

// RL 4.3
router.get("/apisirs6v2/rlempattitiktiga", verifyToken, getRLEmpatTitikTiga);

// ICD RL 5
// router.get("/apisirs6v2/icd/rawat_jalan", verifyToken, getIcdRajal)
router.get(
  "/apisirs6v2/icd/rawat_jalan/find",
  verifyToken,
  getIcdRajalbySearch
);
router.get("/apisirs6v2/icd/rawat_jalan/id", verifyToken, getIcdRajalbyId);

// RL 5.1
router.post(
  "/apisirs6v2/rllimatitiksatu",
  verifyCsrfToken,
  verifyToken,
  insertdataRLLimaTitikSatu
);

router.get("/apisirs6v2/rllimatitiksatu", verifyToken, getDataRLLimaTitikSatu);

router.get(
  "/apisirs6v2/rllimatitiksatu/:id",
  verifyToken,
  getDataRLLimaTitikSatuById
);

router.patch(
  "/apisirs6v2/rllimatitiksatu/:id",
  verifyCsrfToken,
  verifyToken,
  updateDataRLLimaTitikSatu
);

router.delete(
  "/apisirs6v2/rllimatitiksatu/:id",
  verifyCsrfToken,
  verifyToken,
  deleteDataRLLimaTitikSatu
);

// RL 5.1 tab SATUSEHAT (data besar: draft di memori server, rekap wilayah untuk Dinkes)
router.get(
  "/apisirs6v2/rllimatitiksatusatusehat",
  verifyToken,
  cekWilayahRS,
  getRLLimaTitikSatuSatuSehat
);
router.get(
  "/apisirs6v2/rllimatitiksatusatusehat/pratinjau",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getPratinjauRLLimaTitikSatuSatuSehat
);
router.get(
  "/apisirs6v2/rllimatitiksatusatusehat/pratinjau/:draft",
  verifyToken,
  hanyaPeran(PERAN.RS),
  getHalamanDraftRLLimaTitikSatu
);
router.post(
  "/apisirs6v2/rllimatitiksatusatusehat",
  verifyCsrfToken,
  verifyToken,
  hanyaPeran(PERAN.RS),
  simpanRLLimaTitikSatuSatuSehat
);

// RL 5.3
router.get("/apisirs6v2/rllimatitikdua", verifyToken, getRLLimaTitikDua);

// RL 5.3
router.get("/apisirs6v2/rllimatitiktiga", verifyToken, getRLLimatitikTiga);

export default router;
