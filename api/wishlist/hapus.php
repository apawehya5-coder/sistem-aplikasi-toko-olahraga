<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_wishlist = filter_var(
    $input['id_wishlist'] ?? null,
    FILTER_VALIDATE_INT
);

if (!$id_wishlist || $id_wishlist <= 0) {
    kirim_json(false, 'ID wishlist tidak valid.', null, 400);
}

$stmt = mysqli_prepare(
    $koneksi,
    "DELETE FROM wishlist
     WHERE id_wishlist = ? AND id_user = ?"
);

mysqli_stmt_bind_param($stmt, 'ii', $id_wishlist, $id_user);
mysqli_stmt_execute($stmt);

$terhapus = mysqli_stmt_affected_rows($stmt) > 0;
mysqli_stmt_close($stmt);

if (!$terhapus) {
    kirim_json(false, 'Produk favorit tidak ditemukan.', null, 404);
}

kirim_json(true, 'Produk berhasil dihapus dari wishlist.');
