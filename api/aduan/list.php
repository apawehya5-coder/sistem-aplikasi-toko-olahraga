<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['admin online']);

$sql = "SELECT
            a.id_aduan,
            a.id_pelanggan,
            a.id_transaksi,
            a.id_detail,
            a.isi_aduan,
            a.tanggapan_admin,
            a.status,
            a.tanggal_aduan,
            a.tanggal_tanggapan,
            pl.nama_pelanggan,
            pr.nama_produk,
            t.kode_transaksi
        FROM aduan_pelanggan a
        INNER JOIN pelanggan pl
            ON a.id_pelanggan = pl.id_pelanggan
        LEFT JOIN detail_transaksi dt
            ON a.id_detail = dt.id_detail
        LEFT JOIN produk pr
            ON dt.id_produk = pr.id_produk
        LEFT JOIN transaksi t
            ON a.id_transaksi = t.id_transaksi
        ORDER BY a.tanggal_aduan DESC";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    kirim_json(false, 'Gagal mengambil data aduan.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_aduan'] = (int) $row['id_aduan'];
    $items[] = $row;
}

kirim_json(true, 'Data aduan berhasil diambil.', [
    'items' => $items
]);
