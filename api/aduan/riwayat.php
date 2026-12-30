<?php
/**
 * GET: Menampilkan riwayat aduan milik pelanggan yang login.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        a.id_aduan,
        a.id_transaksi,
        a.id_detail,
        a.isi_aduan,
        a.tanggapan_admin,
        a.status,
        a.tanggal_aduan,
        a.tanggal_tanggapan,
        t.kode_transaksi,
        pr.nama_produk
    FROM aduan_pelanggan a
    JOIN pelanggan p ON a.id_pelanggan = p.id_pelanggan
    LEFT JOIN transaksi t ON a.id_transaksi = t.id_transaksi
    LEFT JOIN detail_transaksi d ON a.id_detail = d.id_detail
    LEFT JOIN produk pr ON d.id_produk = pr.id_produk
    WHERE p.id_user = ?
    ORDER BY a.tanggal_aduan DESC"
);

mysqli_stmt_bind_param($stmt, 'i', $user['id_user']);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_aduan'] = (int) $row['id_aduan'];
    $row['id_transaksi'] = (int) $row['id_transaksi'];

    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Riwayat aduan berhasil dimuat.', [
    'items' => $items,
    'total' => count($items)
]);
