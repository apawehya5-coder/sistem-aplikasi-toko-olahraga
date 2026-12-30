<?php
/**
 * GET: Menampilkan daftar pengajuan retur untuk Admin Online.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['admin online']);

$sql = "
    SELECT
        r.id_retur,
        t.kode_transaksi,
        p.nama_pelanggan,
        pr.nama_produk,
        r.alasan,
        r.keterangan,
        r.bukti_retur,
        r.status,
        r.catatan_admin,
        r.tanggal_pengajuan
    FROM pengajuan_retur r
    JOIN detail_transaksi d ON r.id_detail = d.id_detail
    JOIN transaksi t ON d.id_transaksi = t.id_transaksi
    JOIN produk pr ON d.id_produk = pr.id_produk
    JOIN pelanggan p ON t.id_pelanggan = p.id_pelanggan
    ORDER BY r.tanggal_pengajuan DESC
";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    kirim_json(false, 'Gagal mengambil daftar pengajuan retur.', null, 500);
}

$data = [];

while ($row = mysqli_fetch_assoc($result)) {
    $data[] = $row;
}

kirim_json(true, 'Daftar pengajuan retur berhasil dimuat.', [
    'items' => $data,
    'total' => count($data)
]);
