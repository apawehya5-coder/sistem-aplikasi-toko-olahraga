<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$id_produk = filter_input(INPUT_GET, 'id_produk', FILTER_VALIDATE_INT);

if (!$id_produk || $id_produk <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 400);
}

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        id_varian,
        id_produk,
        label_varian,
        stok
     FROM varian_produk
     WHERE id_produk = ?
       AND status = 'aktif'
     ORDER BY id_varian ASC"
);

if (!$stmt) {
    kirim_json(false, 'Gagal mengambil varian produk.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $id_produk);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$varian = [];

while ($row = mysqli_fetch_assoc($result)) {
    $varian[] = [
        'id_varian' => (int) $row['id_varian'],
        'id_produk' => (int) $row['id_produk'],
        'label_varian' => $row['label_varian'],
        'stok' => (int) $row['stok']
    ];
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Varian produk berhasil diambil.', [
    'items' => $varian
]);
