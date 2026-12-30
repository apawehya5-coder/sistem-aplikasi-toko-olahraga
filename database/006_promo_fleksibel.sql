-- Tambahkan deskripsi dan target multi-produk untuk promo.
-- Jalankan satu kali pada db_penjualan; migrasi ini mempertahankan promo lama.
USE `db_penjualan`;

ALTER TABLE `promo`
  ADD COLUMN `deskripsi_promo` text DEFAULT NULL AFTER `nama_promo`;

CREATE TABLE `promo_produk` (
  `id_promo` int(11) NOT NULL,
  `id_produk` int(8) NOT NULL,
  PRIMARY KEY (`id_promo`, `id_produk`),
  KEY `idx_promo_produk_produk` (`id_produk`),
  CONSTRAINT `fk_promo_produk_promo`
    FOREIGN KEY (`id_promo`) REFERENCES `promo` (`id_promo`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_promo_produk_produk`
    FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `promo_produk` (`id_promo`, `id_produk`)
SELECT `id_promo`, `target_id`
FROM `promo`
WHERE `target_tipe` = 'produk'
  AND `target_id` IS NOT NULL;
