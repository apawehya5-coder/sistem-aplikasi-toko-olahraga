<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_login($koneksi);
wajib_role($koneksi, ['admin']);

$input = ambil_input_json();

$id = trim(ambil_teks($input, 'id_kategori'));
$nama = trim(ambil_teks($input, 'nama_kategori'));
$deskripsi = trim(ambil_teks($input, 'deskripsi'));

// Validasi input.
if ($id === '' || !ctype_digit($id) || (int)$id <= 0) {
    kirim_json(false, 'ID kategori tidak valid.', null, 422);
}

if ($nama === '') {
    kirim_json(false, 'Nama kategori wajib diisi.', null, 422);
}

// Pastikan kategori yang ingin diubah tersedia.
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

// Cek nama kategori duplikat, kecuali kategori milik ID ini sendiri.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_kategori FROM kategori
     WHERE nama_kategori = ? AND id_kategori <> ?"
);
mysqli_stmt_bind_param($stmt, 'si', $nama, $id);
mysqli_stmt_execute($stmt);

$duplikat = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if ($duplikat) {
    kirim_json(false, 'Nama kategori sudah digunakan.', null, 409);
}

// Perbarui data.
$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE kategori
     SET nama_kategori = ?, deskripsi = ?
     WHERE id_kategori = ?"
);
mysqli_stmt_bind_param($stmt, 'ssi', $nama, $deskripsi, $id);
mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

kirim_json(true, 'Kategori berhasil diubah.', [
    'id_kategori' => (int)$id,
    'nama_kategori' => $nama,
    'deskripsi' => $deskripsi
]);
