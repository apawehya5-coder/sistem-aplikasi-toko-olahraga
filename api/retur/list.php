<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['admin online']);

$sql = "SELECT
            r.id_retur,
            r.id_detail,
            r.alasan,
            r.keterangan,
            r.bukti_retur,
            r.status,
            r.catatan_admin,
            r.tanggal_pengajuan,
            t.kode_transaksi,
            pl.nama_pelanggan,
            pr.nama_produk
        FROM pengajuan_retur r
        INNER JOIN detail_transaksi dt
            ON r.id_detail = dt.id_detail
        INNER JOIN transaksi t
            ON dt.id_transaksi = t.id_transaksi
        INNER JOIN pelanggan pl
            ON t.id_pelanggan = pl.id_pelanggan
        INNER JOIN produk pr
            ON dt.id_produk = pr.id_produk
        ORDER BY r.tanggal_pengajuan DESC";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    kirim_json(false, 'Gagal mengambil data retur.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_retur'] = (int) $row['id_retur'];
    $row['id_detail'] = (int) $row['id_detail'];
    $items[] = $row;
}

kirim_json(true, 'Data retur berhasil diambil.', [
    'items' => $items
]);
