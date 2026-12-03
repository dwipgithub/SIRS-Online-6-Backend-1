import { buatSatuSehatRL } from "../services/SatuSehatRL.js";
import { databaseSIRS } from "../config/Database.js";
import { RLTigaTitikDelapanPemeriksaan, RLTigaTitikDelapanPemeriksaanGroup, RLTigaTitikDelapanPemeriksaanGroupHeader } from "../models/RLTigaTitikDelapanPemeriksaanModel.js";
import {
  rlTigaTitikDelapan,
  rlTigaTitikDelapanDetail,
  getRSBerdataRL38,
  getDetailRSRL38,
  getRsIdDetailRL38,
} from "../models/RLTigaTitikDelapanModel.js";
import {
  MAKS_RS_PER_HALAMAN,
  RS_PER_HALAMAN_DEFAULT,
  urutkanMenurutNama,
  potongHalaman,
  urutkanBarisPerRS,
} from "../services/HalamanRS.js";
import Joi from "joi";
import joiDate from "@joi/date"
import { periodeAwalBulan, periodeDariQuery } from "../services/Periode.js"

export const getDataRLTigaTitikDelapan = (req, res) => {
  rlTigaTitikDelapan
    .findAll({
      attributes: ["id", "tahun"],
      where: {
        rs_id: req.query.rsId,
        tahun: req.query.tahun,
      },
      include: {
        model: rlTigaTitikDelapanDetail,
        include: {
          model: RLTigaTitikDelapanPemeriksaan,
        },
      },
      order: [[rlTigaTitikDelapanDetail, RLTigaTitikDelapanPemeriksaan, "no", "ASC"]],
    })
    .then((results) => {
      res.status(200).send({
        status: true,
        message: "data found",
        data: results,
      });
    })
    .catch((err) => {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

// GET /apisirs6v2/rltigatitikdelapan?(rsId=A;B;C | semuaWilayah=1&provinsiId=..|kabKotaId=..)&periode=2026-01&page=1&limit=10
// Daftar RS sudah divalidasi terhadap wilayah user oleh middleware
// cekWilayahRS (req.aksesRS.kode); peran RS otomatis hanya RS sendiri.
// Pola sama dengan getRLTigaTitikDua: cari RS yang punya data pada periode,
// urutkan menurut nama, potong per halaman (pagination per RS, bukan per
// baris), lalu ambil detail hanya untuk RS di halaman tersebut.
export const getDataRLTigaTitikDelapanDetailPemeriksaan = async (req, res) => {
  const joi = Joi.extend(joiDate);
  const schema = joi.object({
    rsId: joi.string(),
    semuaWilayah: joi.string().valid("0", "1"),
    provinsiId: joi.string(),
    kabKotaId: joi.string(),
    // nama parameter periode tetap; terima "2026-01" (format lama) dan "2026-1"
    periode: joi.date().format(["YYYY-MM", "YYYY-M"]).required(),
    page: joi.number().integer().min(1),
    limit: joi.number().integer().min(1).max(MAKS_RS_PER_HALAMAN),
  });

  const { error, value } = schema.validate(req.query);
  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  const page = value.page || 1;
  const limit = value.limit || RS_PER_HALAMAN_DEFAULT;
  const periode = req.query.periode;
  // Sementara (sebelum middleware cekWilayahRS terpasang di routes): bila
  // req.aksesRS belum ada, pakai rsId dari query, atau RS milik user.
  // Peran RS selalu dibatasi ke RS sendiri.
  let kodeDipilih;
  if (req.aksesRS) {
    kodeDipilih = req.aksesRS.kode;
  } else if (Number(req.user.jenisUserId) === 4) {
    kodeDipilih = [String(req.user.satKerId)];
  } else {
    kodeDipilih = String(req.query.rsId || req.user.satKerId)
      .split(";")
      .map((k) => k.trim())
      .filter(Boolean);
  }

  try {
    const rsBerdata = kodeDipilih.length ? await getRSBerdataRL38(kodeDipilih, periode) : [];
    const { urut, namaRS } = await urutkanMenurutNama(rsBerdata);
    const { kodeHalaman, pagination } = potongHalaman(urut, kodeDipilih.length, page, limit);
    const rows = kodeHalaman.length ? await getDetailRSRL38(kodeHalaman, periode) : [];
    const data = urutkanBarisPerRS(rows, kodeHalaman).map((row) => ({
      ...row,
      nama_rs: namaRS(row.rs_id),
    }));

    res.status(200).send({
      status: true,
      message: data.length ? "data found" : "data not found",
      data: data,
      rumahSakit: kodeHalaman.map((kode) => ({ kode, nama: namaRS(kode) })),
      pagination: pagination,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      status: false,
      message: "Gagal mengambil data RL 3.8",
    });
  }
};

// rs_id pemilik data detail RL 3.8 (untuk middleware cekAksesData pada
// GET/PATCH/DELETE /apisirs6v2/rltigatitikdelapan/:id). null bila tidak ada.
export const cariRsIdRLTigaTitikDelapan = async (id) => getRsIdDetailRL38(id);

export const getDataRLTigaTitikDelapanById = (req, res) => {
  rlTigaTitikDelapanDetail
    .findOne({
      where: {
        id: req.params.id,
      },
      include: {
        model: RLTigaTitikDelapanPemeriksaan,
        attributes: ["nama"],
      },
    })
    .then((results) => {
      res.status(200).send({
        status: true,
        message: "data found",
        data: results,
      });
    })
    .catch((err) => {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const getDataRLTigaTitikDelapanDetails = (req, res) => {
  rlTigaTitikDelapan
    .findAll({
      include: [{ model: rlTigaTitikDelapanDetail, include: [RLTigaTitikDelapanPemeriksaan] }],
      attributes: ["id", "tahun"],
      where: {
        rs_id: req.user.satKerId,
        user_id: req.user.id,
        periode: req.param.periode,
      },
    })
    .then((results) => {
      res.status(200).send({
        status: true,
        message: "data found",
        data: results,
      });
    })
    .catch((err) => {
      res.status(422).send({
        status: false,
        message: err,
      });
      return;
    });
};

export const insertDataRLTigaTitikDelapan = async (req, res) => {
  const schema = Joi.object({
    // periode: Joi.date().required(),
    periodeBulan: Joi.number().greater(0).less(13).required(),
    periodeTahun: Joi.number().greater(2022).required(),
    data: Joi.array()
      .items(
        Joi.object().keys({
          rLTigaTitikDelapanPemeriksaanId: Joi.number().required(),
          jumlahLaki: Joi.number().min(0),
          jumlahPerempuan: Joi.number().min(0),
          rataLaki: Joi.number().min(0).precision(3),
          rataPerempuan: Joi.number().min(0).precision(3),
        })
      )
      .required(),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }

  let transaction;

  try {
    const periode = periodeAwalBulan(req.body.periodeTahun, req.body.periodeBulan)
    // console.log(periode)
    transaction = await databaseSIRS.transaction();
    const rlInsertHeader = await rlTigaTitikDelapan.create(
      {
        rs_id: req.user.satKerId,
        user_id: req.user.id,
        periode: periode,
      },
      { transaction }
    );

    const dataDetail = req.body.data.map((value, index) => {
      return {
        periode: periode,
        rs_id: req.user.satKerId,
        rl_tiga_titik_delapan_id: rlInsertHeader.id,
        rl_tiga_titik_delapan_pemeriksaan_id: value.rLTigaTitikDelapanPemeriksaanId,
        jumlahLaki: value.jumlahLaki,
        jumlahPerempuan: value.jumlahPerempuan,
        rataLaki: value.rataLaki,
        rataPerempuan: value.rataPerempuan,
        user_id: req.user.id,
      };
    });

    await rlTigaTitikDelapanDetail.bulkCreate(dataDetail, {
      transaction,
      updateOnDuplicate: ["jumlahLaki", "jumlahPerempuan", "rataLaki", "rataPerempuan"],
    });

    await transaction.commit();
    res.status(201).send({
      status: true,
      message: "data created",
      data: {
        id: rlInsertHeader.id,
      },
    });
  } catch (error) {
    console.error(error);
    if (transaction) {
      await transaction.rollback();
    }
  }
};

export const updateDataRLTigaTitikDelapan = async (req, res) => {
  const schema = Joi.object({
    jumlahLaki: Joi.number().min(0),
    jumlahPerempuan: Joi.number().min(0),
    rataLaki: Joi.number().min(0),
    rataPerempuan: Joi.number().min(0),
  });
  const { error, value } = schema.validate(req.body);
  if (error) {
    res.status(404).send({
      status: false,
      message: error.details[0].message,
    });
    return;
  }
  let transaction;
  try {
    transaction = await databaseSIRS.transaction(); 
    const existingData = await rlTigaTitikDelapanDetail.findOne({
      where: {
        id: req.params.id,
        rs_id: req.user.satKerId,
      },transaction
    });
    if (existingData) {
      if (
        existingData.jumlahLaki !== parseInt(req.body.jumlahLaki) ||
        existingData.jumlahPerempuan !== parseInt(req.body.jumlahPerempuan) ||
        existingData.rataLaki !== parseFloat(req.body.rataLaki) ||
        existingData.rataPerempuan !== parseFloat(req.body.rataPerempuan)
      ) {
        existingData.jumlahLaki = parseInt(req.body.jumlahLaki) 
        existingData.jumlahPerempuan = parseInt(req.body.jumlahPerempuan) 
        existingData.rataLaki = parseFloat(req.body.rataLaki)
        existingData.rataPerempuan = parseFloat(req.body.rataPerempuan)
        await existingData.save({ transaction });
        await transaction.commit();

        res.status(201).send({
          status: true,
          message: "Data Diperbaharui",
        });
      } else {
        await transaction.rollback();
        res.status(200).send({
          status: false,
          message: "Nilai baru sama dengan nilai yang sebelumnya, tidak ada pembaruan",
        });
      }
    } else {
      await transaction.rollback();
      res.status(400).send({
        status: false,
        message: "Data tidak ditemukan",
      });
    }
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
    }
    res.status(500).send({
      status: false,
      message: "Gagal Memperbaharui Data",
    });
  }
};

export const deleteDataRLTigaTitikDelapan = async (req, res) => {
  let transaction;
  try {
    transaction = await databaseSIRS.transaction();
    const count = await rlTigaTitikDelapanDetail.destroy({
      where: {
        id: req.params.id,
        rs_id: req.user.satKerId,
      },
    });
    if (count != 0) {
      await transaction.commit();
      res.status(201).send({
        status: true,
        message: "Data Berhasil Dihapus",
        data: {
          deleted_rows: count,
        },
      });
    } else {
      await transaction.rollback();
      res.status(404).send({
        status: false,
        message: "Data Tidak Berhasil di Hapus",
      });
    }
  } catch (error) {
    await transaction.rollback();
    res.status(500).send({
      status: false,
      message: error,
    });
  }
};

// ===================================================================
// Tab SATUSEHAT RL 3.8 (lihat services/SatuSehatRL.js untuk alur lengkap)
// API: {{base_url}}/rl38?bulan_laporan=YYYY-MM&organization_id=..
//      -> data.tahun, data.group_pemeriksaan[].pemeriksaan[] (angka berupa teks)
// Diratakan: satu baris per pemeriksaan, nama_group ikut disimpan.
// Tabel rl_tiga_titik_delapan_satusehat TANPA kunci unik -> mode "ganti".
// rata_rata_* decimal(10,2) & boleh NULL (SATUSEHAT bisa mengirim null).
// ===================================================================
const satuSehatRL38 = buatSatuSehatRL({
  kode: "rl38",
  label: "RL 3.8",
  path: "/rl38",
  paramBulan: "bulan_laporan",
  paramOrg: "organization_id",
  daftar: (data) =>
    (data.group_pemeriksaan || []).flatMap((g) =>
      (g.pemeriksaan || []).map((p) => ({
        tahun: data.tahun,
        nama_group_id: g.nama_group_id,
        nama_group: g.nama_group,
        pemeriksaan_id: p.pemeriksaan_id,
        pemeriksaan: p.pemeriksaan,
        jumlah_laki_laki: (p.jumlah_pemeriksaan || {}).laki_laki,
        jumlah_perempuan: (p.jumlah_pemeriksaan || {}).perempuan,
        rata_rata_laki_laki: (p.nilai_rata_rata || {}).laki_laki,
        rata_rata_perempuan: (p.nilai_rata_rata || {}).perempuan,
      }))
    ),
  tabel: "rl_tiga_titik_delapan_satusehat",
  kolomBulan: "bulan_laporan",
  kolomOrg: "organization_id",
  teks: [
    ["nama_group", "nama_group"],
    ["pemeriksaan", "pemeriksaan"],
  ],
  angka: [
    ["tahun", "tahun", (x) => x.tahun],
    ["nama_group_id", "nama_group_id", (x) => x.nama_group_id],
    ["pemeriksaan_id", "pemeriksaan_id", (x) => x.pemeriksaan_id],
    ["jumlah_laki_laki", "jumlah_laki_laki", (x) => x.jumlah_laki_laki],
    ["jumlah_perempuan", "jumlah_perempuan", (x) => x.jumlah_perempuan],
    ["rata_rata_laki_laki", "rata_rata_laki_laki", (x) => x.rata_rata_laki_laki, { desimal: true }],
    ["rata_rata_perempuan", "rata_rata_perempuan", (x) => x.rata_rata_perempuan, { desimal: true }],
  ],
  kunci: ["nama_group", "pemeriksaan"],
  modeSimpan: "ganti",
});
export const getRLTigaTitikDelapanSatuSehat = satuSehatRL38.getTersimpan;
export const getPratinjauRLTigaTitikDelapanSatuSehat = satuSehatRL38.getPratinjau;
export const simpanRLTigaTitikDelapanSatuSehat = satuSehatRL38.simpan;
