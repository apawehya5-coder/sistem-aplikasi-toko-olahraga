<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$query = mysqli_query(
    $koneksi,
    "SELECT
        p.id_produk,
        p.id_kategori,
        k.nama_kategori,
        p.nama_produk,
        p.harga_jual,
        p.promo,
        p.stok,
        p.deskripsi,
        p.gambar,

        COALESCE((
            SELECT MAX(pm.diskon)
            FROM promo pm
            WHERE pm.status = 'aktif'
              AND CURDATE() BETWEEN pm.tanggal_mulai
                                AND pm.tanggal_selesai
              AND pm.berlaku_untuk IN ('online', 'keduanya')
              AND (
                  pm.target_tipe = 'semua'
                  OR (
                      pm.target_tipe = 'produk'
                      AND (
                          pm.target_id = p.id_produk
                          OR EXISTS (
                              SELECT 1
                              FROM promo_produk pp
                              WHERE pp.id_promo = pm.id_promo
                                AND pp.id_produk = p.id_produk
                          )
                      )
                  )
                  OR (
                      pm.target_tipe = 'kategori'
                      AND pm.target_id = p.id_kategori
                  )
              )
        ), 0) AS diskon_kampanye

    FROM produk p
    LEFT JOIN kategori k
        ON p.id_kategori = k.id_kategori
    WHERE p.status = 'ready'
    ORDER BY p.id_produk DESC"
);

if (!$query) {
    kirim_json(false, 'Gagal mengambil katalog produk.', null, 500);
}

$produk = [];

while ($row = mysqli_fetch_assoc($query)) {
    $hargaJual = (float) $row['harga_jual'];
    $hargaPromoProduk = (float) $row['promo'];
    $diskonKampanye = (float) $row['diskon_kampanye'];

    // Harga promo lama dari tabel produk.
    $hargaAkhir = $hargaJual;

    if ($hargaPromoProduk > 0 && $hargaPromoProduk < $hargaAkhir) {
        $hargaAkhir = $hargaPromoProduk;
    }

    // Promo kampanye dari tabel promo.
    if ($diskonKampanye > 0) {
        $hargaKampanye = $hargaJual *
            (1 - ($diskonKampanye / 100));

        if ($hargaKampanye < $hargaAkhir) {
            $hargaAkhir = $hargaKampanye;
        }
    }

    $row['harga_akhir'] = round($hargaAkhir, 2);
    $row['diskon_kampanye'] = $diskonKampanye;

    $produk[] = $row;
}

kirim_json(
    true,
    'Katalog produk berhasil diambil.',
    $produk
);
