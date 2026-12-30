<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_login($koneksi);
wajib_role($koneksi, ['admin']);

// Ambil data yang dikirim frontend.
$input = ambil_input_json();

$nama = trim(ambil_teks($input, 'nama_kategori'));
$deskripsi = trim(ambil_teks($input, 'deskripsi'));

// Validasi nama kategori.
if ($nama === '') {
    kirim_json(false, 'Nama kategori wajib diisi.', null, 422);
}

// Cek apakah kategori sudah ada.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_kategori FROM kategori WHERE nama_kategori = ? LIMIT 1"
);
mysqli_stmt_bind_param($stmt, 's', $nama);
mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);
$kategori_ada = mysqli_fetch_assoc($hasil);

mysqli_stmt_close($stmt);

if ($kategori_ada) {
    kirim_json(false, 'Kategori tersebut sudah tersedia.', null, 409);
}

// Simpan kategori ke database.
$stmt = mysqli_prepare(
    $koneksi,
    "INSERT INTO kategori (nama_kategori, deskripsi) VALUES (?, ?)"
);
mysqli_stmt_bind_param($stmt, 'ss', $nama, $deskripsi);
mysqli_stmt_execute($stmt);

$id_baru = mysqli_insert_id($koneksi);
mysqli_stmt_close($stmt);

kirim_json(true, 'Kategori berhasil ditambahkan.', [
    'id_kategori' => $id_baru,
    'nama_kategori' => $nama,
    'deskripsi' => $deskripsi
], 201);
