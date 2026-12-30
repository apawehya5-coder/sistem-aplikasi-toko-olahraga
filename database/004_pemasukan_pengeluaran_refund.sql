-- Perluas kategori keuangan dan catat pengembalian dana.
-- Jalankan satu kali setelah tabel transaksi, pembayaran, dan users tersedia.
USE `db_penjualan`;

ALTER TABLE `pemasukan`
  MODIFY `kategori_pemasukan`
    ENUM('laba','penjualan stok barang','pendapatan lain') NOT NULL;

ALTER TABLE `pengeluaran`
  MODIFY `kategori_pengeluaran`
    ENUM('pembayaran gaji karyawan','pembelian stok barang','biaya operasional') NOT NULL;

CREATE TABLE `pengembalian_dana` (
  `id_pengembalian` int(11) NOT NULL AUTO_INCREMENT,
  `id_transaksi` int(8) NOT NULL,
  `id_pembayaran` int(11) DEFAULT NULL,
  `id_user` int(8) DEFAULT NULL,
  `jumlah` decimal(15,2) NOT NULL,
  `tanggal` date NOT NULL,
  `status` enum('diproses','selesai','dibatalkan') NOT NULL DEFAULT 'diproses',
  `keterangan` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id_pengembalian`),
  KEY `idx_pengembalian_transaksi` (`id_transaksi`),
  KEY `idx_pengembalian_pembayaran` (`id_pembayaran`),
  CONSTRAINT `fk_pengembalian_transaksi`
    FOREIGN KEY (`id_transaksi`) REFERENCES `transaksi` (`id_transaksi`),
  CONSTRAINT `fk_pengembalian_pembayaran`
    FOREIGN KEY (`id_pembayaran`) REFERENCES `pembayaran` (`id_pembayaran`),
  CONSTRAINT `fk_pengembalian_user`
    FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
