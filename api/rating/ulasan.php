<?php
/**
 * GET: Mengambil rating dan ulasan publik suatu produk.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$id_produk = (int) ($_GET['id_produk'] ?? 0);

if ($id_produk <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 400);
}

// Ambil ringkasan rating.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        COUNT(u.id_ulasan) AS jumlah_ulasan,
        COALESCE(AVG(u.rating), 0) AS rata_rating
     FROM ulasan_produk u
     INNER JOIN detail_transaksi dt
        ON u.id_detail = dt.id_detail
     WHERE dt.id_produk = ?"
);

mysqli_stmt_bind_param($stmt, 'i', $id_produk);
mysqli_stmt_execute($stmt);

$ringkasan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

// Ambil daftar ulasan.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        u.id_ulasan,
        u.rating,
        u.ulasan,
        u.tanggal_ulasan
     FROM ulasan_produk u
     INNER JOIN detail_transaksi dt
        ON u.id_detail = dt.id_detail
     WHERE dt.id_produk = ?
     ORDER BY u.tanggal_ulasan DESC, u.id_ulasan DESC"
);

mysqli_stmt_bind_param($stmt, 'i', $id_produk);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $items[] = [
        'id_ulasan' => (int) $row['id_ulasan'],
        'rating' => (int) $row['rating'],
        'ulasan' => $row['ulasan'],
        'tanggal_ulasan' => $row['tanggal_ulasan']
    ];
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Rating dan ulasan berhasil diambil.', [
    'jumlah_ulasan' => (int) $ringkasan['jumlah_ulasan'],
    'rata_rating' => round((float) $ringkasan['rata_rating'], 1),
    'items' => $items
]);
