<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

// Endpoint ini hanya menerima GET.
wajib_metode('GET');

// Pastikan pengguna sudah login dan memiliki role admin.
wajib_login($koneksi);
wajib_role($koneksi, ['admin', 'admin online']);

// Ambil seluruh kategori dari database.
$query = mysqli_query(
    $koneksi,
    "SELECT id_kategori, nama_kategori, deskripsi
     FROM kategori
     ORDER BY id_kategori DESC"
);

$kategori = [];

while ($row = mysqli_fetch_assoc($query)) {
    $kategori[] = $row;
}

// Kirim hasil dalam format JSON.
kirim_json(true, 'Data kategori berhasil diambil.', $kategori);
