<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_pelanggan
     FROM pelanggan
     WHERE id_user = ?
     LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$pelanggan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$pelanggan) {
    kirim_json(true, 'Belum ada data pelanggan.', [
        'items' => []
    ]);
}

$id_pelanggan = (int) $pelanggan['id_pelanggan'];

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        id_alamat,
        label_alamat,
        nama_penerima,
        no_telp,
        alamat_lengkap,
        kota,
        provinsi,
        kode_pos,
        is_utama
     FROM alamat_pengiriman
     WHERE id_pelanggan = ?
     ORDER BY is_utama DESC, id_alamat DESC"
);

mysqli_stmt_bind_param($stmt, 'i', $id_pelanggan);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Alamat berhasil diambil.', [
    'items' => $items
]);
