<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_keranjang = filter_var($input['id_keranjang'] ?? null, FILTER_VALIDATE_INT);
$jumlah = filter_var($input['jumlah'] ?? null, FILTER_VALIDATE_INT);

if (!$id_keranjang || $id_keranjang <= 0) {
    kirim_json(false, 'ID keranjang tidak valid.', null, 400);
}

if (!$jumlah || $jumlah <= 0) {
    kirim_json(false, 'Jumlah produk minimal 1.', null, 400);
}

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT vp.stok
     FROM keranjang kr
     INNER JOIN varian_produk vp ON kr.id_varian = vp.id_varian
     WHERE kr.id_keranjang = ?
       AND kr.id_user = ?
       AND vp.status = 'aktif'
     LIMIT 1"
);

if (!$stmt) {
    kirim_json(false, 'Gagal memeriksa stok varian.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'ii', $id_keranjang, $id_user);
mysqli_stmt_execute($stmt);

$item = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$item) {
    kirim_json(false, 'Item keranjang atau varian tidak ditemukan.', null, 404);
}

$stok = (int) $item['stok'];

if ($jumlah > $stok) {
    kirim_json(false, 'Jumlah melebihi stok varian.', [
        'stok' => $stok
    ], 400);
}

$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE keranjang
     SET jumlah = ?
     WHERE id_keranjang = ?
       AND id_user = ?"
);

if (!$stmt) {
    kirim_json(false, 'Gagal memperbarui keranjang.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'iii', $jumlah, $id_keranjang, $id_user);
mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

kirim_json(true, 'Jumlah produk berhasil diperbarui.', [
    'id_keranjang' => $id_keranjang,
    'jumlah' => $jumlah
]);
