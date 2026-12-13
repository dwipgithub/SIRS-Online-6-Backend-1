-- Konfigurasi tab menu per RL: tab SIRS (Manual) dan tab SATUSEHAT, ON (1) / OFF (0).
-- Contoh mematikan tab SATUSEHAT RL 3.2:
--   UPDATE tab_menu_rl SET satusehat = 0 WHERE kode_rl = 'RL32';
-- RL yang tidak ada barisnya di tabel ini dianggap kedua tab ON.
CREATE TABLE IF NOT EXISTS tab_menu_rl (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kode_rl VARCHAR(10) NOT NULL COMMENT 'sama dengan nama folder komponen, mis. RL32',
  nama VARCHAR(100) NOT NULL,
  sirs_manual TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'tab SIRS (Manual): 1 = ON, 0 = OFF',
  satusehat TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'tab SATUSEHAT: 1 = ON, 0 = OFF',
  urutan INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_tab_menu_rl_kode (kode_rl)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO tab_menu_rl (kode_rl, nama, sirs_manual, satusehat, urutan) VALUES
  ('RL31',  'RL 3.1 Indikator Pelayanan',                         1, 1,  1),
  ('RL32',  'RL 3.2 Rawat Inap',                                  1, 1,  2),
  ('RL33',  'RL 3.3 Rawat Darurat',                               1, 1,  3),
  ('RL34',  'RL 3.4 Pengunjung',                                  1, 1,  4),
  ('RL35',  'RL 3.5 Kunjungan',                                   1, 1,  5),
  ('RL36',  'RL 3.6 Kebidanan',                                   1, 1,  6),
  ('RL37',  'RL 3.7 Neonatal, Bayi, dan Balita',                  1, 1,  7),
  ('RL38',  'RL 3.8 Laboratorium',                                1, 1,  8),
  ('RL39',  'RL 3.9 Radiologi',                                   1, 1,  9),
  ('RL310', 'RL 3.10 Rujukan',                                    1, 1, 10),
  ('RL311', 'RL 3.11 Gigi Dan Mulut',                             1, 1, 11),
  ('RL312', 'RL 3.12 Pembedahan',                                 1, 1, 12),
  ('RL313', 'RL 3.13 Rehabilitasi Medik',                         1, 1, 13),
  ('RL314', 'RL 3.14 Pelayanan Khusus',                           1, 1, 14),
  ('RL315', 'RL 3.15 Kesehatan Jiwa',                             1, 1, 15),
  ('RL316', 'RL 3.16 Keluarga Berencana',                         1, 1, 16),
  ('RL317', 'RL 3.17 Farmasi Pengadaan Obat',                     1, 1, 17),
  ('RL318', 'RL 3.18 Farmasi Resep',                              1, 1, 18),
  ('RL319', 'RL 3.19 Cara Bayar',                                 1, 1, 19),
  ('RL41',  'RL 4.1 Morbiditas Pasien Rawat Inap',                1, 1, 20),
  ('RL42',  'RL 4.2 10 Besar Penyakit Rawat Inap',                1, 1, 21),
  ('RL43',  'RL 4.3 10 Besar Kematian Penyakit Pasien Rawat Inap',1, 1, 22),
  ('RL51',  'RL 5.1 Morbiditas Pasien Rawat Jalan',               1, 1, 23),
  ('RL52',  'RL 5.2 10 Besar Kasus Baru Penyakit Rawat Jalan',    1, 1, 24),
  ('RL53',  'RL 5.3 10 Besar Kunjungan Penyakit Rawat Jalan',     1, 1, 25)
ON DUPLICATE KEY UPDATE nama = VALUES(nama), urutan = VALUES(urutan);
