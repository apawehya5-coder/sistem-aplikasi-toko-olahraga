<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$query = mysqli_query(
    $koneksi,
    "SELECT id_kategori, nama_kategori, deskripsi
     FROM kategori
     ORDER BY nama_kategori ASC"
);

$kategori = [];

while ($row = mysqli_fetch_assoc($query)) {
    $kategori[] = $row;
}

kirim_json(
    true,
    'Data kategori publik berhasil diambil.',
    $kategori
);
