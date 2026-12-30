-- Simpan riwayat pemeriksaan pembayaran oleh Pihak Keuangan.
-- Jalankan satu kali setelah tabel pembayaran dan users tersedia.
USE `db_penjualan`;

CREATE TABLE `rekonsiliasi_keuangan` (
  `id_rekonsiliasi` int(11) NOT NULL AUTO_INCREMENT,
  `id_pembayaran` int(11) NOT NULL,
  `id_user` int(8) DEFAULT NULL,
  `nominal_transaksi` decimal(15,2) NOT NULL,
  `nominal_pembayaran` decimal(15,2) NOT NULL DEFAULT 0.00,
  `status_pemeriksaan` enum('sesuai','belum diterima','selisih','bermasalah') NOT NULL,
  `catatan` text DEFAULT NULL,
  `tanggal_pemeriksaan` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_rekonsiliasi`),
  KEY `idx_rekonsiliasi_pembayaran` (`id_pembayaran`),
  CONSTRAINT `fk_rekonsiliasi_pembayaran`
    FOREIGN KEY (`id_pembayaran`) REFERENCES `pembayaran` (`id_pembayaran`),
  CONSTRAINT `fk_rekonsiliasi_user`
    FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
