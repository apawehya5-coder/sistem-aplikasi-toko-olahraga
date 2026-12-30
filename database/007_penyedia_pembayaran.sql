ALTER TABLE pembayaran
    ADD COLUMN penyedia_pembayaran VARCHAR(20) NULL DEFAULT NULL AFTER metode;
