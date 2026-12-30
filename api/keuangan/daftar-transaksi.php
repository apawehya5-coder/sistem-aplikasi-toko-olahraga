<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['Keuangan']);

$dari = $_GET['dari'] ?? '';
$sampai = $_GET['sampai'] ?? '';
$jenis = $_GET['jenis'] ?? 'semua';
$halamanInput = $_GET['halaman'] ?? '1';
$halaman = is_string($halamanInput)
    ? filter_var($halamanInput, FILTER_VALIDATE_INT)
    : false;

if (!is_string($dari) || !is_string($sampai) || !is_string($jenis)) {
    kirim_json(false, 'Filter transaksi tidak valid.', null, 422);
}

$dari = trim($dari);
$sampai = trim($sampai);
$jenis = trim($jenis);

function tanggal_valid_daftar_transaksi($tanggal)
{
    $format = DateTime::createFromFormat('!Y-m-d', $tanggal);
    return $format && $format->format('Y-m-d') === $tanggal;
}

if (
    ($dari !== '' && !tanggal_valid_daftar_transaksi($dari)) ||
    ($sampai !== '' && !tanggal_valid_daftar_transaksi($sampai))
) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 422);
}

if ($dari !== '' && $sampai !== '' && $dari > $sampai) {
    kirim_json(false, 'Tanggal awal tidak boleh melebihi tanggal akhir.', null, 422);
}

if (!in_array($jenis, ['semua', 'online', 'toko'], true)) {
    kirim_json(false, 'Jenis transaksi tidak valid.', null, 422);
}

if ($halaman === false || $halaman < 1) {
    kirim_json(false, 'Nomor halaman tidak valid.', null, 422);
}

$tanggalMaksimum = date('Y-m-d');
$tanggalMinimum = '1000-01-01';
$dariQuery = $dari !== '' ? $dari : $tanggalMinimum;
$sampaiQuery = $sampai !== '' ? $sampai : $tanggalMaksimum;

if ($dariQuery > $sampaiQuery) {
    kirim_json(false, 'Tanggal awal tidak boleh melebihi tanggal akhir.', null, 422);
}

$jenisQuery = $jenis === 'semua' ? '' : $jenis;
$perHalaman = 50;

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT COUNT(*) AS total
     FROM transaksi t
     WHERE t.tanggal BETWEEN ? AND ?
       AND (? = '' OR t.jenis_transaksi = ?)"
);

mysqli_stmt_bind_param(
    $stmt,
    'ssss',
    $dariQuery,
    $sampaiQuery,
    $jenisQuery,
    $jenisQuery
);
mysqli_stmt_execute($stmt);
$jumlahHasil = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

$total = (int) $jumlahHasil['total'];
$totalHalaman = max(1, (int) ceil($total / $perHalaman));
$halaman = min($halaman, $totalHalaman);
$offset = ($halaman - 1) * $perHalaman;

$sql = "
    SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.jenis_transaksi,
        t.total,
        t.status_transaksi,
        COALESCE(pl.nama_pelanggan, u.nama, '-') AS nama_pihak,
        pb.id_pembayaran,
        pb.metode,
        pb.jumlah_bayar,
        pb.tanggal_bayar,
        pb.status_pembayaran,
        pb.status_verifikasi,
        rk.status_pemeriksaan,
        rk.catatan AS catatan_pemeriksaan,
        rk.tanggal_pemeriksaan,
        pemeriksa.nama AS nama_pemeriksa
    FROM transaksi t
    LEFT JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan
    LEFT JOIN users u
        ON t.id_user_petugas = u.id_user
    LEFT JOIN (
        SELECT p.*
        FROM pembayaran p
        INNER JOIN (
            SELECT id_transaksi, MAX(id_pembayaran) AS id_pembayaran
            FROM pembayaran
            GROUP BY id_transaksi
        ) terbaru
            ON p.id_pembayaran = terbaru.id_pembayaran
    ) pb
        ON t.id_transaksi = pb.id_transaksi
    LEFT JOIN (
        SELECT r.*
        FROM rekonsiliasi_keuangan r
        INNER JOIN (
            SELECT id_pembayaran, MAX(id_rekonsiliasi) AS id_rekonsiliasi
            FROM rekonsiliasi_keuangan
            GROUP BY id_pembayaran
        ) terbaru
            ON r.id_rekonsiliasi = terbaru.id_rekonsiliasi
    ) rk
        ON pb.id_pembayaran = rk.id_pembayaran
    LEFT JOIN users pemeriksa
        ON rk.id_user = pemeriksa.id_user
    WHERE t.tanggal BETWEEN ? AND ?
      AND (? = '' OR t.jenis_transaksi = ?)
    ORDER BY t.tanggal DESC, t.id_transaksi DESC
    LIMIT $perHalaman OFFSET $offset
";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Gagal menyiapkan daftar transaksi.', null, 500);
}

mysqli_stmt_bind_param(
    $stmt,
    'ssss',
    $dariQuery,
    $sampaiQuery,
    $jenisQuery,
    $jenisQuery
);
mysqli_stmt_execute($stmt);
$hasil = mysqli_stmt_get_result($stmt);

$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $row['id_transaksi'] = (int) $row['id_transaksi'];
    $row['total'] = (float) $row['total'];
    $row['id_pembayaran'] = $row['id_pembayaran'] === null
        ? null
        : (int) $row['id_pembayaran'];
    $row['jumlah_bayar'] = $row['jumlah_bayar'] === null
        ? null
        : (float) $row['jumlah_bayar'];
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Daftar transaksi berhasil dimuat.', [
    'items' => $items,
    'pagination' => [
        'halaman' => $halaman,
        'per_halaman' => $perHalaman,
        'total_halaman' => $totalHalaman,
        'total' => $total
    ],
    'filter' => [
        'dari' => $dariQuery,
        'sampai' => $sampaiQuery,
        'jenis' => $jenis
    ]
]);
