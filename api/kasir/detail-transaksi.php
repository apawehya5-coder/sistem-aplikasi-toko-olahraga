<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['kasir']);

$id = (int) ($_GET['id'] ?? 0);

if ($id <= 0) {
    kirim_json(false, 'ID transaksi tidak valid.', null, 422);
}

$sql = "
    SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.total,
        t.status_transaksi,
        u.nama AS nama_kasir,
        pb.metode,
        pb.status_pembayaran
    FROM transaksi t
    LEFT JOIN users u ON t.id_user_petugas = u.id_user
    LEFT JOIN pembayaran pb ON t.id_transaksi = pb.id_transaksi
    WHERE t.id_transaksi = ?
      AND t.jenis_transaksi = 'toko'
    LIMIT 1
";

$stmt = mysqli_prepare($koneksi, $sql);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);

$transaksi = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$transaksi) {
    kirim_json(false, 'Transaksi tidak ditemukan.', null, 404);
}

$sql_detail = "
    SELECT
        p.nama_produk,
        dt.harga_satuan,
        dt.jumlah,
        dt.subtotal
    FROM detail_transaksi dt
    JOIN produk p ON dt.id_produk = p.id_produk
    WHERE dt.id_transaksi = ?
";

$stmt = mysqli_prepare($koneksi, $sql_detail);
mysqli_stmt_bind_param($stmt, 'i', $id);
mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Detail transaksi berhasil diambil.', [
    'transaksi' => $transaksi,
    'items' => $items
]);
