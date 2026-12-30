<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$sql = "
    SELECT
        r.id_retur,
        r.id_detail,
        r.alasan,
        r.keterangan,
        r.bukti_retur,
        r.status,
        r.catatan_admin,
        r.tanggal_pengajuan,
        r.tanggal_diproses,
        t.kode_transaksi,
        p.nama_produk,
        d.jumlah,
        d.harga_satuan
    FROM pengajuan_retur r
    JOIN detail_transaksi d
        ON r.id_detail = d.id_detail
    JOIN transaksi t
        ON d.id_transaksi = t.id_transaksi
    JOIN produk p
        ON d.id_produk = p.id_produk
    JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan
    WHERE pl.id_user = ?
    ORDER BY r.tanggal_pengajuan DESC
";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan data riwayat retur.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Riwayat retur berhasil dimuat.', [
    'items' => $items
]);
