<?php
/**
 * GET: Mengambil laporan penjualan berdasarkan periode tanggal.
 * Khusus Admin/Pemilik.
 */

require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin']);

// Ambil filter tanggal dari URL
$tanggal_dari = $_GET['dari'] ?? '2000-01-01';
$tanggal_sampai = $_GET['sampai'] ?? date('Y-m-d');

// Validasi format tanggal
function tanggal_valid($tanggal)
{
    $format = DateTime::createFromFormat('!Y-m-d', $tanggal);

    return $format && $format->format('Y-m-d') === $tanggal;
}

if (!tanggal_valid($tanggal_dari) || !tanggal_valid($tanggal_sampai)) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 422);
}

if ($tanggal_dari > $tanggal_sampai) {
    kirim_json(false, 'Tanggal awal tidak boleh melebihi tanggal akhir.', null, 422);
}

// Ambil transaksi dan nama pelanggan/kasir
$stmt = mysqli_prepare($koneksi, "
    SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.jenis_transaksi,
        COALESCE(p.nama_pelanggan, u.nama, '-') AS nama_pihak,
        t.total,
        t.status_transaksi
    FROM transaksi t
    LEFT JOIN pelanggan p
        ON t.id_pelanggan = p.id_pelanggan
    LEFT JOIN users u
        ON t.id_user_petugas = u.id_user
    WHERE t.tanggal BETWEEN ? AND ?
    ORDER BY t.tanggal DESC, t.id_transaksi DESC
");

mysqli_stmt_bind_param($stmt, 'ss', $tanggal_dari, $tanggal_sampai);
mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);

$transaksi = [];
$total_penjualan = 0;

while ($row = mysqli_fetch_assoc($hasil)) {
    $row['total'] = (float) $row['total'];
    $total_penjualan += $row['total'];

    $transaksi[] = $row;
}

mysqli_stmt_close($stmt);

// Kirim hasil dalam format JSON
kirim_json(true, 'Laporan penjualan berhasil diambil.', [
    'periode' => [
        'dari' => $tanggal_dari,
        'sampai' => $tanggal_sampai
    ],
    'jumlah_transaksi' => count($transaksi),
    'total_penjualan' => $total_penjualan,
    'transaksi' => $transaksi
]);
