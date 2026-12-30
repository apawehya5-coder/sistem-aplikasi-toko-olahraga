<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_login($koneksi);
wajib_role($koneksi, ['admin']);

$input = ambil_input_json();

$id = trim(ambil_teks($input, 'id_produk'));
$id_kategori = trim(ambil_teks($input, 'id_kategori'));
$nama = trim(ambil_teks($input, 'nama_produk'));
$harga = trim(ambil_teks($input, 'harga_jual'));
$promo = trim(ambil_teks($input, 'promo'));
$stok = trim(ambil_teks($input, 'stok'));
$deskripsi = trim(ambil_teks($input, 'deskripsi'));

if (
    $id === '' || $id_kategori === '' || $nama === '' ||
    $harga === '' || $stok === ''
) {
    kirim_json(false, 'Data wajib belum lengkap.', null, 422);
}

if (
    !ctype_digit($id) ||
    !ctype_digit($id_kategori) ||
    !is_numeric($harga) ||
    !is_numeric($stok) ||
    ($promo !== '' && !is_numeric($promo))
) {
    kirim_json(false, 'Format data tidak valid.', null, 422);
}

$id = (int)$id;
$id_kategori = (int)$id_kategori;
$harga = (float)$harga;
$promo = $promo === '' ? 0 : (float)$promo;
$stok = (int)$stok;

if (
    $id <= 0 ||
    $id_kategori <= 0 ||
    $harga <= 0 ||
    $stok < 0 ||
    $promo < 0 ||
    ($promo > 0 && $promo >= $harga)
) {
    kirim_json(false, 'Nilai data tidak valid. Harga promo harus lebih kecil dari harga normal.', null, 422);
}

// Pastikan produk tersedia.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_produk FROM produk WHERE id_produk = ?"
);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);
$produk = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$produk) {
    kirim_json(false, 'Produk tidak ditemukan.', null, 404);
}

// Pastikan kategori tersedia.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_kategori FROM kategori WHERE id_kategori = ?"
);
mysqli_stmt_bind_param($stmt, 'i', $id_kategori);
mysqli_stmt_execute($stmt);
$kategori = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$kategori) {
    kirim_json(false, 'Kategori tidak ditemukan.', null, 404);
}

// Perbarui produk.
$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE produk
     SET id_kategori = ?, nama_produk = ?, harga_jual = ?,
         promo = ?, stok = ?, deskripsi = ?
     WHERE id_produk = ?"
);

mysqli_stmt_bind_param(
    $stmt,
    'isddisi',
    $id_kategori,
    $nama,
    $harga,
    $promo,
    $stok,
    $deskripsi,
    $id
);

mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

kirim_json(true, 'Produk berhasil diubah.');
