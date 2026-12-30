-- Simpan arsip append-only untuk laporan keuangan yang diterbitkan Keuangan.
-- Jalankan satu kali pada db_penjualan setelah tabel users tersedia.
USE `db_penjualan`;

CREATE TABLE `laporan_keuangan_terbit` (
  `id_laporan` int(11) NOT NULL AUTO_INCREMENT,
  `id_user_penerbit` int(8) DEFAULT NULL,
  `nama_penerbit` varchar(225) NOT NULL,
  `periode` enum('harian','mingguan','bulanan') NOT NULL,
  `tanggal_mulai` date NOT NULL,
  `tanggal_akhir` date NOT NULL,
  `omzet_terverifikasi` decimal(30,2) NOT NULL,
  `kas_masuk` decimal(30,2) NOT NULL,
  `kas_keluar` decimal(30,2) NOT NULL,
  `arus_kas_bersih` decimal(30,2) NOT NULL,
  `data_snapshot` JSON NOT NULL,
  `tanggal_terbit` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_laporan`),
  KEY `idx_laporan_terbit_periode`
    (`tanggal_mulai`, `tanggal_akhir`, `tanggal_terbit`),
  KEY `idx_laporan_terbit_user` (`id_user_penerbit`),
  CONSTRAINT `fk_laporan_terbit_user`
    FOREIGN KEY (`id_user_penerbit`) REFERENCES `users` (`id_user`)
    ON DELETE SET NULL,
  CONSTRAINT `chk_laporan_terbit_rentang`
    CHECK (`tanggal_mulai` <= `tanggal_akhir`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
