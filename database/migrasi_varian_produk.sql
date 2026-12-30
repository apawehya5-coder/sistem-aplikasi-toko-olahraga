-- =====================================================
-- MIGRASI SISTEM VARIAN PRODUK
-- Database: db_penjualan
-- Tujuan: Mendukung ukuran, warna, kapasitas, dan stok
-- =====================================================

-- 1. Membuat tabel varian produk
CREATE TABLE varian_produk (
    id_varian INT AUTO_INCREMENT PRIMARY KEY,
    id_produk INT NOT NULL,
    label_varian VARCHAR(150) NOT NULL,
    sku VARCHAR(100) DEFAULT NULL,
    stok INT NOT NULL DEFAULT 0,
    status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unik_produk_varian (id_produk, label_varian),
    UNIQUE KEY unik_sku_varian (sku),
    INDEX idx_varian_produk (id_produk),

    CONSTRAINT fk_varian_produk
        FOREIGN KEY (id_produk)
        REFERENCES produk(id_produk)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- 2. Membuat satu varian default untuk setiap produk lama
-- Stok lama dipindahkan ke varian "Satu Ukuran"

INSERT INTO varian_produk (
    id_produk,
    label_varian,
    stok
)
SELECT
    id_produk,
    'Satu Ukuran',
    GREATEST(COALESCE(stok, 0), 0)
FROM produk;


-- 3. Menambahkan id_varian pada keranjang
ALTER TABLE keranjang
ADD COLUMN id_varian INT NULL AFTER id_produk;


-- 4. Menghubungkan keranjang lama ke varian default

UPDATE keranjang kr
INNER JOIN varian_produk vp
    ON vp.id_produk = kr.id_produk
   AND vp.label_varian = 'Satu Ukuran'
SET kr.id_varian = vp.id_varian;


-- 5. Mengubah id_varian keranjang menjadi wajib diisi

ALTER TABLE keranjang
MODIFY id_varian INT NOT NULL;


-- 6. Mengganti indeks unik keranjang
-- Agar satu produk dapat memiliki beberapa varian
-- pada keranjang pelanggan yang sama.

ALTER TABLE keranjang
DROP INDEX unik_keranjang,
ADD UNIQUE KEY unik_keranjang_varian
    (id_user, id_varian);


-- 7. Menambahkan foreign key varian ke keranjang

ALTER TABLE keranjang
ADD CONSTRAINT fk_keranjang_varian
FOREIGN KEY (id_varian)
REFERENCES varian_produk(id_varian)
ON DELETE CASCADE
ON UPDATE CASCADE;


-- 8. Menambahkan informasi varian pada detail transaksi

ALTER TABLE detail_transaksi
ADD COLUMN id_varian INT NULL AFTER id_produk,
ADD COLUMN varian_snapshot VARCHAR(255) NULL
AFTER id_varian;


-- 9. Menghubungkan transaksi lama dengan varian default

UPDATE detail_transaksi dt
INNER JOIN varian_produk vp
    ON vp.id_produk = dt.id_produk
   AND vp.label_varian = 'Satu Ukuran'
SET
    dt.id_varian = vp.id_varian,
    dt.varian_snapshot = 'Satu Ukuran';


-- 10. Menambahkan foreign key pada detail transaksi

ALTER TABLE detail_transaksi
ADD INDEX idx_detail_varian (id_varian),
ADD CONSTRAINT fk_detail_varian
FOREIGN KEY (id_varian)
REFERENCES varian_produk(id_varian)
ON DELETE SET NULL
ON UPDATE CASCADE;


-- 11. Memastikan stok produk utama mencerminkan
-- total stok seluruh variannya.

UPDATE produk p
SET p.stok = (
    SELECT COALESCE(SUM(vp.stok), 0)
    FROM varian_produk vp
    WHERE vp.id_produk = p.id_produk
);


-- =====================================================
-- MIGRASI VARIAN PRODUK SELESAI
-- =====================================================
