<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_login($koneksi);
wajib_role($koneksi, ['admin', 'admin online']);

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
        p.status,
        p.target_gender,
        p.jenis_olahraga,
        p.is_new
    FROM produk p
    LEFT JOIN kategori k
        ON p.id_kategori = k.id_kategori
    ORDER BY p.id_produk DESC"
);

if (!$query) {
    kirim_json(false, 'Gagal mengambil data produk.', null, 500);
}

$produk = [];

while ($row = mysqli_fetch_assoc($query)) {
    $row['id_produk'] = (int) $row['id_produk'];
    $row['id_kategori'] = (int) $row['id_kategori'];
    $row['harga_jual'] = (float) $row['harga_jual'];
    $row['promo'] = (float) $row['promo'];
    $row['stok'] = (int) $row['stok'];
    $row['is_new'] = (int) $row['is_new'];

    $produk[] = $row;
}

kirim_json(true, 'Data produk berhasil diambil.', $produk);