-- Menambahkan role 'admin online'. Semua role lama tetap ada, data tidak berubah.
-- Aman dijalankan lebih dari sekali.
USE `db_penjualan`;

ALTER TABLE `users`
  MODIFY `role` ENUM('admin','kasir','Keuangan','staff Gudang','pelanggan','admin online') NOT NULL;
