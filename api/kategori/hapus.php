<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_login($koneksi);
wajib_role($koneksi, ['admin']);

$input = ambil_input_json();
$id = trim(ambil_teks($input, 'id_kategori'));

// Validasi ID.
if ($id === '' || !ctype_digit($id) || (int)$id <= 0) {
    kirim_json(false, 'ID kategori tidak valid.', null, 422);
}

// Pastikan kategori tersedia.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_kategori FROM kategori WHERE id_kategori = ?"
);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);

$kategori = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$kategori) {
    kirim_json(false, 'Kategori tidak ditemukan.', null, 404);
}

// Cek apakah kategori masih digunakan produk.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT COUNT(*) AS jumlah FROM produk WHERE id_kategori = ?"
);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);

$hasil = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if ((int)$hasil['jumlah'] > 0) {
    kirim_json(
        false,
        'Kategori tidak dapat dihapus karena masih digunakan oleh produk.',
        null,
        409
    );
}

// Hapus kategori.
$stmt = mysqli_prepare(
    $koneksi,
    "DELETE FROM kategori WHERE id_kategori = ?"
);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

kirim_json(true, 'Kategori berhasil dihapus.');
