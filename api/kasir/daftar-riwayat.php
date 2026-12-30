<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['kasir']);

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
    LEFT JOIN users u
        ON t.id_user_petugas = u.id_user
    LEFT JOIN pembayaran pb
        ON t.id_transaksi = pb.id_transaksi
    WHERE t.jenis_transaksi = 'toko'
    ORDER BY t.id_transaksi DESC
    LIMIT 20
";

$stmt = mysqli_prepare($koneksi, $sql);
mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Riwayat transaksi berhasil diambil.', [
    'items' => $items,
    'total' => count($items)
]);
