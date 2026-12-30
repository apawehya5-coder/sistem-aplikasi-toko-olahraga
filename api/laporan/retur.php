<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin']);

$dari = $_GET['dari'] ?? '';
$sampai = $_GET['sampai'] ?? '';

if ($dari !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dari)) {
    kirim_json(false, 'Format tanggal awal tidak valid.', null, 422);
}

if ($sampai !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $sampai)) {
    kirim_json(false, 'Format tanggal akhir tidak valid.', null, 422);
}

if ($dari !== '' && $sampai !== '' && $dari > $sampai) {
    kirim_json(false, 'Tanggal awal tidak boleh melebihi tanggal akhir.', null, 422);
}

$sql = "
    SELECT
        r.id_retur,
        r.tanggal_pengajuan,
        t.kode_transaksi,
        p.nama_produk,
        d.jumlah,
        r.alasan,
        r.keterangan,
        r.status,
        r.catatan_admin,
        r.tanggal_diproses
    FROM pengajuan_retur r
    JOIN detail_transaksi d ON r.id_detail = d.id_detail
    JOIN transaksi t ON d.id_transaksi = t.id_transaksi
    JOIN produk p ON d.id_produk = p.id_produk
    WHERE 1=1
";

$tipe = '';
$parameter = [];

if ($dari !== '') {
    $sql .= " AND DATE(r.tanggal_pengajuan) >= ?";
    $tipe .= 's';
    $parameter[] = $dari;
}

if ($sampai !== '') {
    $sql .= " AND DATE(r.tanggal_pengajuan) <= ?";
    $tipe .= 's';
    $parameter[] = $sampai;
}

$sql .= " ORDER BY r.tanggal_pengajuan DESC";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan laporan retur.', null, 500);
}

if ($parameter) {
    mysqli_stmt_bind_param($stmt, $tipe, ...$parameter);
}

mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$retur = [];

while ($row = mysqli_fetch_assoc($result)) {
    $retur[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Laporan retur berhasil dimuat.', [
    'retur' => $retur,
    'total_retur' => count($retur)
]);
