ALTER TABLE gambar_produk
    ADD COLUMN id_varian INT NULL AFTER id_produk,
    ADD INDEX idx_gambar_produk_varian (id_varian),
    ADD CONSTRAINT fk_gambar_produk_varian
        FOREIGN KEY (id_varian) REFERENCES varian_produk(id_varian)
        ON DELETE SET NULL ON UPDATE CASCADE;
