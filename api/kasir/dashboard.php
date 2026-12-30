<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['kasir']);

try {
    // Statistik transaksi offline hari ini
    $sqlStatistik = "
        SELECT
            COUNT(*) AS total_transaksi,
            COALESCE(SUM(total), 0) AS total_penjualan,
            COALESCE(AVG(total), 0) AS rata_rata
        FROM transaksi
        WHERE jenis_transaksi = 'toko'
          AND status_transaksi = 'transaksi berhasil'
          AND tanggal = CURDATE()
    ";

    $hasilStatistik = mysqli_query($koneksi, $sqlStatistik);
    $statistik = mysqli_fetch_assoc($hasilStatistik);

    // Tiga transaksi offline terbaru
    $sqlTerbaru = "
        SELECT
            t.id_transaksi,
            t.kode_transaksi,
            t.tanggal,
            t.total,
            u.nama AS nama_kasir,
            p.metode,
            p.status_pembayaran
        FROM transaksi t
        LEFT JOIN users u
            ON t.id_user_petugas = u.id_user
        LEFT JOIN pembayaran p
            ON p.id_transaksi = t.id_transaksi
        WHERE t.jenis_transaksi = 'toko'
        ORDER BY t.id_transaksi DESC
        LIMIT 3
    ";

    $hasilTerbaru = mysqli_query($koneksi, $sqlTerbaru);
    $terbaru = [];

    while ($row = mysqli_fetch_assoc($hasilTerbaru)) {
        $terbaru[] = $row;
    }

    kirim_json(true, 'Dashboard kasir berhasil dimuat.', [
        'statistik' => $statistik,
        'transaksi_terbaru' => $terbaru
    ]);

} catch (Throwable $e) {
    error_log('Dashboard kasir: ' . $e->getMessage());
    kirim_json(false, 'Gagal mengambil data dashboard kasir.', null, 500);
}
