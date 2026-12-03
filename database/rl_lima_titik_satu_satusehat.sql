-- Tabel data RL 5.1 Morbiditas Pasien Rawat Jalan dari SATUSEHAT ({{base_url}}/rl51).
-- Nama kolom mengikuti formulir SIRS RL 5.1:
--   "Jumlah Kasus Baru Menurut Golongan Umur"
--     Golongan Umur "< 1 Jam", Laki-laki -> golongan_umur_kurang_1_jam_laki_laki
--   "Jumlah Kunjungan Pasien", Laki-laki -> jumlah_kunjungan_pasien_laki_laki
-- Satu baris per (organization_id, bulan_laporan, kode_icd).
--
-- Tabel lama rl_lima_titik_satu_satusehat (format satu baris per golongan umur,
-- dipakai fitur RL 5.1 SATUSEHAT lama) TIDAK dihapus, hanya diganti nama menjadi
-- rl_lima_titik_satu_satusehat_lama sebagai cadangan. Bila sudah tidak diperlukan:
--   DROP TABLE rl_lima_titik_satu_satusehat_lama;
RENAME TABLE rl_lima_titik_satu_satusehat TO rl_lima_titik_satu_satusehat_lama;

CREATE TABLE rl_lima_titik_satu_satusehat (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_satusehat VARCHAR(50) NULL COMMENT 'id dari respons SATUSEHAT',
  organization_id VARCHAR(50) NOT NULL,
  bulan_laporan DATE NOT NULL COMMENT 'tanggal 1 bulan laporan',
  kode_icd VARCHAR(20) NOT NULL,
  diagnosis VARCHAR(255) NULL,
  golongan_umur_kurang_1_jam_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur < 1 Jam - Laki-laki',
  golongan_umur_kurang_1_jam_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur < 1 Jam - Perempuan',
  golongan_umur_1_23_jam_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 1 - 23 Jam - Laki-laki',
  golongan_umur_1_23_jam_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 1 - 23 Jam - Perempuan',
  golongan_umur_1_7_hari_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 1 - 7 Hari - Laki-laki',
  golongan_umur_1_7_hari_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 1 - 7 Hari - Perempuan',
  golongan_umur_8_28_hari_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 8 - 28 Hari - Laki-laki',
  golongan_umur_8_28_hari_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 8 - 28 Hari - Perempuan',
  golongan_umur_29_hari_kurang_3_bulan_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 29 Hari - <3 Bulan - Laki-laki',
  golongan_umur_29_hari_kurang_3_bulan_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 29 Hari - <3 Bulan - Perempuan',
  golongan_umur_3_kurang_6_bulan_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 3 - <6 Bulan - Laki-laki',
  golongan_umur_3_kurang_6_bulan_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 3 - <6 Bulan - Perempuan',
  golongan_umur_6_11_bulan_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 6 - 11 Bulan - Laki-laki',
  golongan_umur_6_11_bulan_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 6 - 11 Bulan - Perempuan',
  golongan_umur_1_4_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 1 - 4 Tahun - Laki-laki',
  golongan_umur_1_4_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 1 - 4 Tahun - Perempuan',
  golongan_umur_5_9_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 5 - 9 Tahun - Laki-laki',
  golongan_umur_5_9_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 5 - 9 Tahun - Perempuan',
  golongan_umur_10_14_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 10 - 14 Tahun - Laki-laki',
  golongan_umur_10_14_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 10 - 14 Tahun - Perempuan',
  golongan_umur_15_19_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 15 - 19 Tahun - Laki-laki',
  golongan_umur_15_19_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 15 - 19 Tahun - Perempuan',
  golongan_umur_20_24_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 20 - 24 Tahun - Laki-laki',
  golongan_umur_20_24_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 20 - 24 Tahun - Perempuan',
  golongan_umur_25_29_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 25 - 29 Tahun - Laki-laki',
  golongan_umur_25_29_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 25 - 29 Tahun - Perempuan',
  golongan_umur_30_34_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 30 - 34 Tahun - Laki-laki',
  golongan_umur_30_34_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 30 - 34 Tahun - Perempuan',
  golongan_umur_35_39_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 35 - 39 Tahun - Laki-laki',
  golongan_umur_35_39_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 35 - 39 Tahun - Perempuan',
  golongan_umur_40_44_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 40 - 44 Tahun - Laki-laki',
  golongan_umur_40_44_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 40 - 44 Tahun - Perempuan',
  golongan_umur_45_49_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 45 - 49 Tahun - Laki-laki',
  golongan_umur_45_49_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 45 - 49 Tahun - Perempuan',
  golongan_umur_50_54_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 50 - 54 Tahun - Laki-laki',
  golongan_umur_50_54_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 50 - 54 Tahun - Perempuan',
  golongan_umur_55_59_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 55 - 59 Tahun - Laki-laki',
  golongan_umur_55_59_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 55 - 59 Tahun - Perempuan',
  golongan_umur_60_64_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 60 - 64 Tahun - Laki-laki',
  golongan_umur_60_64_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 60 - 64 Tahun - Perempuan',
  golongan_umur_65_69_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 65 - 69 Tahun - Laki-laki',
  golongan_umur_65_69_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 65 - 69 Tahun - Perempuan',
  golongan_umur_70_74_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 70 - 74 Tahun - Laki-laki',
  golongan_umur_70_74_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 70 - 74 Tahun - Perempuan',
  golongan_umur_75_79_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 75 - 79 Tahun - Laki-laki',
  golongan_umur_75_79_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 75 - 79 Tahun - Perempuan',
  golongan_umur_80_84_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 80 - 84 Tahun - Laki-laki',
  golongan_umur_80_84_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur 80 - 84 Tahun - Perempuan',
  golongan_umur_lebih_sama_85_tahun_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur ≥ 85 Tahun - Laki-laki',
  golongan_umur_lebih_sama_85_tahun_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Kasus baru golongan umur ≥ 85 Tahun - Perempuan',
  jumlah_kunjungan_pasien_laki_laki INT NOT NULL DEFAULT 0 COMMENT 'Jumlah Kunjungan Pasien - Laki-laki',
  jumlah_kunjungan_pasien_perempuan INT NOT NULL DEFAULT 0 COMMENT 'Jumlah Kunjungan Pasien - Perempuan',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_rl51_satusehat (organization_id, bulan_laporan, kode_icd),
  KEY idx_rl51_bulan_org (bulan_laporan, organization_id),
  KEY idx_rl51_kode_icd (kode_icd)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
