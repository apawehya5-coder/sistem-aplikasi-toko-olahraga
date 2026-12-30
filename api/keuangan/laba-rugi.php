<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/laporan-keuangan.php';

wajib_metode('GET');
wajib_role($koneksi, ['Keuangan']);

$rentang = rentang_laporan_keuangan(
    $_GET['periode'] ?? 'mingguan',
    $_GET['tanggal'] ?? date('Y-m-d')
);

mysqli_begin_transaction($koneksi, MYSQLI_TRANS_START_WITH_CONSISTENT_SNAPSHOT);

try {
    $laporan = hitung_rekap_keuangan(
        $koneksi,
        $rentang['periode'],
        $rentang['tanggal_mulai'],
        $rentang['tanggal_akhir']
    );
    mysqli_commit($koneksi);

} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    throw $error;
}

kirim_json(true, 'Rekap keuangan berhasil dimuat.', $laporan);
