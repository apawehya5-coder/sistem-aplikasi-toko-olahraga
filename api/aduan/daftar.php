<?php
/**
 * GET: Menampilkan daftar aduan pelanggan untuk Admin Online.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['admin online']);

$sql = "
    SELECT
        a.id_aduan,
        a.id_transaksi,
        a.id_detail,
        a.isi_aduan,
        a.tanggapan_admin,
        a.status,
        a.tanggal_aduan,
        a.tanggal_tanggapan,
        p.nama_pelanggan,
        t.kode_transaksi,
        pr.nama_produk
    FROM aduan_pelanggan a
    JOIN pelanggan p ON a.id_pelanggan = p.id_pelanggan
    LEFT JOIN transaksi t ON a.id_transaksi = t.id_transaksi
    LEFT JOIN detail_transaksi d ON a.id_detail = d.id_detail
    LEFT JOIN produk pr ON d.id_produk = pr.id_produk
    ORDER BY a.tanggal_aduan DESC
";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    kirim_json(false, 'Gagal mengambil daftar aduan.', null, 500);
}

$data = [];

while ($row = mysqli_fetch_assoc($result)) {
    $data[] = $row;
}

kirim_json(true, 'Daftar aduan berhasil dimuat.', [
    'items' => $data,
    'total' => count($data)
]);
