<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_keranjang = filter_var($input['id_keranjang'] ?? null, FILTER_VALIDATE_INT);

if (!$id_keranjang || $id_keranjang <= 0) {
    kirim_json(false, 'ID keranjang tidak valid.', null, 400);
}

$stmt = mysqli_prepare(
    $koneksi,
    "DELETE FROM keranjang
     WHERE id_keranjang = ? AND id_user = ?"
);

mysqli_stmt_bind_param($stmt, 'ii', $id_keranjang, $id_user);
mysqli_stmt_execute($stmt);

$terhapus = mysqli_stmt_affected_rows($stmt);
mysqli_stmt_close($stmt);

if ($terhapus === 0) {
    kirim_json(false, 'Item keranjang tidak ditemukan.', null, 404);
}

kirim_json(true, 'Produk berhasil dihapus dari keranjang.', [
    'id_keranjang' => $id_keranjang
]);
