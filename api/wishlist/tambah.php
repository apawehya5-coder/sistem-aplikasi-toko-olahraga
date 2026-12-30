<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_produk = filter_var(
    $input['id_produk'] ?? null,
    FILTER_VALIDATE_INT
);

if (!$id_produk || $id_produk <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 400);
}

// Pastikan produk tersedia.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_produk FROM produk
     WHERE id_produk = ? AND status = 'ready'"
);

mysqli_stmt_bind_param($stmt, 'i', $id_produk);
mysqli_stmt_execute($stmt);

$produk = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$produk) {
    kirim_json(false, 'Produk tidak ditemukan atau tidak tersedia.', null, 404);
}

// Simpan wishlist tanpa membuat data duplikat.
$stmt = mysqli_prepare(
    $koneksi,
    "INSERT IGNORE INTO wishlist (id_user, id_produk)
     VALUES (?, ?)"
);

mysqli_stmt_bind_param($stmt, 'ii', $id_user, $id_produk);
mysqli_stmt_execute($stmt);

$berhasil = mysqli_stmt_affected_rows($stmt) > 0;
mysqli_stmt_close($stmt);

if (!$berhasil) {
    kirim_json(true, 'Produk sudah ada di wishlist.');
}

kirim_json(true, 'Produk berhasil ditambahkan ke wishlist.', [
    'id_produk' => $id_produk
]);
