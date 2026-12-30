<?php
/**
 * GET: Mengambil laporan mutasi stok berdasarkan periode.
 * Khusus Admin/Pemilik.
 */

require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin']);

// Ambil filter tanggal
$tanggal_dari = $_GET['dari'] ?? '2000-01-01';
$tanggal_sampai = $_GET['sampai'] ?? date('Y-m-d');

// Validasi tanggal
function tanggal_valid_mutasi($tanggal)
{
    $format = DateTime::createFromFormat('!Y-m-d', $tanggal);

    return $format && $format->format('Y-m-d') === $tanggal;
}

if (
    !tanggal_valid_mutasi($tanggal_dari) ||
    !tanggal_valid_mutasi($tanggal_sampai)
) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 422);
}

if ($tanggal_dari > $tanggal_sampai) {
    kirim_json(false, 'Tanggal awal tidak boleh melebihi tanggal akhir.', null, 422);
}

// Ambil data mutasi stok
$stmt = mysqli_prepare($koneksi, "
    SELECT
        m.id_mutasi,
        m.tanggal,
        p.nama_produk,
        m.jenis_mutasi,
        m.jumlah,
        COALESCE(u.nama, '-') AS nama_petugas,
        m.keterangan
    FROM mutasi_stok m
    LEFT JOIN produk p
        ON m.id_produk = p.id_produk
    LEFT JOIN users u
        ON m.id_user = u.id_user
    WHERE m.tanggal BETWEEN ? AND ?
    ORDER BY m.tanggal DESC, m.id_mutasi DESC
");

mysqli_stmt_bind_param($stmt, 'ss', $tanggal_dari, $tanggal_sampai);
mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);

$mutasi = [];
$total_barang = 0;
$total_masuk = 0;
$total_keluar = 0;

while ($row = mysqli_fetch_assoc($hasil)) {
    $row['jumlah'] = (int) $row['jumlah'];

    $total_barang += $row['jumlah'];

    if ($row['jenis_mutasi'] === 'masuk') {
        $total_masuk += $row['jumlah'];
    } elseif ($row['jenis_mutasi'] === 'keluar') {
        $total_keluar += $row['jumlah'];
    }

    $mutasi[] = $row;
}

mysqli_stmt_close($stmt);

// Kirim JSON
kirim_json(true, 'Laporan mutasi stok berhasil diambil.', [
    'periode' => [
        'dari' => $tanggal_dari,
        'sampai' => $tanggal_sampai
    ],
    'jumlah_mutasi' => count($mutasi),
    'total_barang' => $total_barang,
    'total_masuk' => $total_masuk,
    'total_keluar' => $total_keluar,
    'mutasi' => $mutasi
]);
