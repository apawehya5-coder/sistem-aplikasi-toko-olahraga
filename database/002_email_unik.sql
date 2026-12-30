-- Email dipakai untuk login, jadi tidak boleh sama pada dua akun.
-- Jalankan SEKALI. Sebelumnya, pastikan query cek di bawah tidak menghasilkan baris:
--   SELECT email, COUNT(*) FROM users WHERE email <> '' GROUP BY email HAVING COUNT(*) > 1;
USE `db_penjualan`;

-- Email kosong dijadikan NULL (NULL boleh berulang pada index UNIQUE)
UPDATE `users` SET `email` = NULL WHERE `email` = '';

ALTER TABLE `users` ADD UNIQUE KEY `uq_users_email` (`email`);
