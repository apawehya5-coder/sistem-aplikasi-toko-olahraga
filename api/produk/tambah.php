<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_login($koneksi);
wajib_role($koneksi, ['admin']);

$input = ambil_input_json();

$id_kategori = trim(ambil_teks($input, 'id_kategori'));
$nama = trim(ambil_teks($input, 'nama_produk'));
$harga = trim(ambil_teks($input, 'harga_jual'));
$promo = trim(ambil_teks($input, 'promo'));
$stok = trim(ambil_teks($input, 'stok'));
$deskripsi = trim(ambil_teks($input, 'deskripsi'));

// Validasi input wajib.
if ($id_kategori === '' || $nama === '' || $harga === '' || $stok === '') {
    kirim_json(false, 'Kategori, nama, harga, dan stok wajib diisi.', null, 422);
}

// Validasi angka.
if (
    !ctype_digit($id_kategori) ||
    !is_numeric($harga) ||
    !is_numeric($stok) ||
    ($promo !== '' && !is_numeric($promo))
) {
    kirim_json(false, 'Format angka tidak valid.', null, 422);
}

$harga = (float)$harga;
$stok = (int)$stok;
$promo = $promo === '' ? 0 : (float)$promo;
$id_kategori = (int)$id_kategori;

// Validasi nilai.
if ($harga <= 0 || $stok < 0 || $promo < 0 || ($promo > 0 && $promo >= $harga)) {
    kirim_json(false, 'Harga harus lebih dari 0, stok tidak boleh negatif, dan harga promo harus lebih kecil dari harga normal.', null, 422);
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

// Simpan produk.
$stmt = mysqli_prepare(
    $koneksi,
    "INSERT INTO produk
    (id_kategori, nama_produk, harga_jual, promo, stok, deskripsi, status)
    VALUES (?, ?, ?, ?, ?, ?, 'ready')"
);

mysqli_stmt_bind_param(
    $stmt,
    'isddis',
    $id_kategori,
    $nama,
    $harga,
    $promo,
    $stok,
    $deskripsi
);

mysqli_stmt_execute($stmt);

$id_baru = mysqli_insert_id($koneksi);
mysqli_stmt_close($stmt);

kirim_json(true, 'Produk berhasil ditambahkan.', [
    'id_produk' => $id_baru,
    'nama_produk' => $nama
], 201);
