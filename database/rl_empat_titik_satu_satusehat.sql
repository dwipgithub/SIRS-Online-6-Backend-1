-- Tabel data RL 4.1 Morbiditas Pasien Rawat Inap dari SATUSEHAT ({{base_url}}/rl41).
-- Nama kolom mengikuti formulir SIRS RL 4.1:
--   "Jumlah Pasien Keluar (Hidup & Mati) Menurut Golongan Umur"
--     Golongan Umur "< 1 Jam", Laki-laki -> golongan_umur_kurang_1_jam_laki_laki
--   "Jumlah Pasien Keluar Mati", Laki-laki -> jumlah_pasien_keluar_mati_laki_laki
-- Pemetaan dari respons SATUSEHAT:
--   kelompok_umur[rentang].L / .P      -> golongan_umur_<golongan>_laki_laki / _perempuan
--   jumlah_keluar_mati.L/.P/.total       -> jumlah_pasien_keluar_mati_laki_laki/_perempuan/_total
--   (jumlah_keluar_hidup_mati tidak disimpan; totalnya = jumlah seluruh golongan umur)
--   id -> id_satusehat
-- Satu baris per (organization_id, bulan_laporan, kode_icd).
-- PERHATIAN: DROP TABLE menghapus seluruh isi tabel lama.
DROP TABLE IF EXISTS rl_empat_titik_satu_satusehat;
CREATE TABLE rl_empat_titik_satu_satusehat (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_satusehat VARCHAR(50) NULL COMMENT 'id dari respons SATUSEHAT',
  organization_id VARCHAR(50) NOT NULL,
  bulan_laporan DATE NOT NULL COMMENT 'tanggal 1 bulan laporan',
  kode_icd VARCHAR(20) NOT NULL,
  diagnosis VARCHAR(255) NULL,
  golongan_umur_kurang_1_jam_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur < 1 Jam - Laki-laki',
  golongan_umur_kurang_1_jam_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur < 1 Jam - Perempuan',
  golongan_umur_1_23_jam_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 1 - 23 Jam - Laki-laki',
  golongan_umur_1_23_jam_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 1 - 23 Jam - Perempuan',
  golongan_umur_1_7_hari_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 1 - 7 Hari - Laki-laki',
  golongan_umur_1_7_hari_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 1 - 7 Hari - Perempuan',
  golongan_umur_8_28_hari_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 8 - 28 Hari - Laki-laki',
  golongan_umur_8_28_hari_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 8 - 28 Hari - Perempuan',
  golongan_umur_29_hari_kurang_3_bulan_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 29 Hari - <3 Bulan - Laki-laki',
  golongan_umur_29_hari_kurang_3_bulan_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 29 Hari - <3 Bulan - Perempuan',
  golongan_umur_3_kurang_6_bulan_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 3 - <6 Bulan - Laki-laki',
  golongan_umur_3_kurang_6_bulan_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 3 - <6 Bulan - Perempuan',
  golongan_umur_6_11_bulan_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 6 - 11 Bulan - Laki-laki',
  golongan_umur_6_11_bulan_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 6 - 11 Bulan - Perempuan',
  golongan_umur_1_4_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 1 - 4 Tahun - Laki-laki',
  golongan_umur_1_4_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 1 - 4 Tahun - Perempuan',
  golongan_umur_5_9_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 5 - 9 Tahun - Laki-laki',
  golongan_umur_5_9_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 5 - 9 Tahun - Perempuan',
  golongan_umur_10_14_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 10 - 14 Tahun - Laki-laki',
  golongan_umur_10_14_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 10 - 14 Tahun - Perempuan',
  golongan_umur_15_19_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 15 - 19 Tahun - Laki-laki',
  golongan_umur_15_19_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 15 - 19 Tahun - Perempuan',
  golongan_umur_20_24_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 20 - 24 Tahun - Laki-laki',
  golongan_umur_20_24_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 20 - 24 Tahun - Perempuan',
  golongan_umur_25_29_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 25 - 29 Tahun - Laki-laki',
  golongan_umur_25_29_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 25 - 29 Tahun - Perempuan',
  golongan_umur_30_34_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 30 - 34 Tahun - Laki-laki',
  golongan_umur_30_34_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 30 - 34 Tahun - Perempuan',
  golongan_umur_35_39_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 35 - 39 Tahun - Laki-laki',
  golongan_umur_35_39_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 35 - 39 Tahun - Perempuan',
  golongan_umur_40_44_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 40 - 44 Tahun - Laki-laki',
  golongan_umur_40_44_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 40 - 44 Tahun - Perempuan',
  golongan_umur_45_49_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 45 - 49 Tahun - Laki-laki',
  golongan_umur_45_49_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 45 - 49 Tahun - Perempuan',
  golongan_umur_50_54_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 50 - 54 Tahun - Laki-laki',
  golongan_umur_50_54_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 50 - 54 Tahun - Perempuan',
  golongan_umur_55_59_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 55 - 59 Tahun - Laki-laki',
  golongan_umur_55_59_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 55 - 59 Tahun - Perempuan',
  golongan_umur_60_64_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 60 - 64 Tahun - Laki-laki',
  golongan_umur_60_64_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 60 - 64 Tahun - Perempuan',
  golongan_umur_65_69_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 65 - 69 Tahun - Laki-laki',
  golongan_umur_65_69_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 65 - 69 Tahun - Perempuan',
  golongan_umur_70_74_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 70 - 74 Tahun - Laki-laki',
  golongan_umur_70_74_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 70 - 74 Tahun - Perempuan',
  golongan_umur_75_79_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 75 - 79 Tahun - Laki-laki',
  golongan_umur_75_79_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 75 - 79 Tahun - Perempuan',
  golongan_umur_80_84_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 80 - 84 Tahun - Laki-laki',
  golongan_umur_80_84_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur 80 - 84 Tahun - Perempuan',
  golongan_umur_lebih_sama_85_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur ≥ 85 Tahun - Laki-laki',
  golongan_umur_lebih_sama_85_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Golongan umur ≥ 85 Tahun - Perempuan',
  jumlah_pasien_keluar_mati_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Jumlah Pasien Keluar Mati - Laki-laki',
  jumlah_pasien_keluar_mati_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Jumlah Pasien Keluar Mati - Perempuan',
  jumlah_pasien_keluar_mati_total INT NOT NULL DEFAULT 0 COMMENT 'Jumlah Pasien Keluar Mati - Total',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_rl41_satusehat (organization_id, bulan_laporan, kode_icd),
  KEY idx_rl41_bulan_org (bulan_laporan, organization_id),
  KEY idx_rl41_kode_icd (kode_icd)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
