<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_login($koneksi);
wajib_role($koneksi, ['admin']);

// Ambil ID produk dari form.
$id = trim($_POST['id_produk'] ?? '');

if ($id === '' || !ctype_digit($id) || (int)$id <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 422);
}

$id = (int)$id;

// Pastikan produk tersedia.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_produk, gambar FROM produk WHERE id_produk = ?"
);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);

$produk = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$produk) {
    kirim_json(false, 'Produk tidak ditemukan.', null, 404);
}

// Pastikan file gambar dikirim.
if (!isset($_FILES['gambar'])) {
    kirim_json(false, 'File gambar wajib dipilih.', null, 422);
}

$file = $_FILES['gambar'];

if ($file['error'] !== UPLOAD_ERR_OK) {
    kirim_json(false, 'Upload gambar gagal. Periksa file yang dipilih.', null, 422);
}

// Maksimal ukuran file 2 MB.
$batas_ukuran = 2 * 1024 * 1024;

if ($file['size'] > $batas_ukuran) {
    kirim_json(false, 'Ukuran gambar maksimal 2 MB.', null, 422);
}

// Periksa tipe file berdasarkan isi file, bukan nama file.
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

$format_diizinkan = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp'
];

if (!isset($format_diizinkan[$mime])) {
    kirim_json(false, 'Format gambar harus JPG, PNG, atau WEBP.', null, 422);
}

// Pastikan file benar-benar gambar.
if (getimagesize($file['tmp_name']) === false) {
    kirim_json(false, 'File yang dipilih bukan gambar valid.', null, 422);
}

// Siapkan folder penyimpanan.
$folder = __DIR__ . '/../../uploads/products/';

if (!is_dir($folder) && !mkdir($folder, 0755, true)) {
    kirim_json(false, 'Folder penyimpanan gambar gagal dibuat.', null, 500);
}

// Buat nama file acak.
$nama_file = bin2hex(random_bytes(16))
    . '.' . $format_diizinkan[$mime];

$tujuan = $folder . $nama_file;

// Pindahkan gambar ke folder uploads.
if (!move_uploaded_file($file['tmp_name'], $tujuan)) {
    kirim_json(false, 'Gambar gagal disimpan.', null, 500);
}

// Simpan nama gambar ke database.
$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE produk SET gambar = ? WHERE id_produk = ?"
);
mysqli_stmt_bind_param($stmt, 'si', $nama_file, $id);
mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

// Hapus gambar lama jika ada.
if (!empty($produk['gambar'])) {
    $gambar_lama = basename($produk['gambar']);
    $path_lama = $folder . $gambar_lama;

    if (is_file($path_lama)) {
        unlink($path_lama);
    }
}

kirim_json(true, 'Gambar produk berhasil diupload.', [
    'id_produk' => $id,
    'gambar' => $nama_file,
    'url_gambar' => 'uploads/products/' . $nama_file
]);
