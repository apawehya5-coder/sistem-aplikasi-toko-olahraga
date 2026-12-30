<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/laporan-keuangan.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['Keuangan']);
$input = ambil_input_json();

$rentang = rentang_laporan_keuangan(
    $input['periode'] ?? null,
    $input['tanggal'] ?? null
);

mysqli_begin_transaction($koneksi, MYSQLI_TRANS_START_WITH_CONSISTENT_SNAPSHOT);

try {
    $laporan = hitung_rekap_keuangan(
        $koneksi,
        $rentang['periode'],
        $rentang['tanggal_mulai'],
        $rentang['tanggal_akhir']
    );
    $data_snapshot = json_encode($laporan, JSON_UNESCAPED_UNICODE);

    if ($data_snapshot === false) {
        throw new RuntimeException('Gagal membentuk snapshot laporan: ' . json_last_error_msg());
    }

    $id_user_penerbit = (int) $user['id_user'];
    $nama_penerbit = $user['nama'];
    $omzet_terverifikasi = $laporan['penjualan']['total'];
    $kas_masuk = $laporan['arus_kas']['total_masuk'];
    $kas_keluar = $laporan['arus_kas']['total_keluar'];
    $arus_kas_bersih = $laporan['arus_kas']['bersih_periode'];

    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO laporan_keuangan_terbit
            (id_user_penerbit, nama_penerbit, periode, tanggal_mulai, tanggal_akhir,
             omzet_terverifikasi, kas_masuk, kas_keluar, arus_kas_bersih, data_snapshot)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    mysqli_stmt_bind_param(
        $stmt,
        'isssssssss',
        $id_user_penerbit,
        $nama_penerbit,
        $rentang['periode'],
        $rentang['tanggal_mulai'],
        $rentang['tanggal_akhir'],
        $omzet_terverifikasi,
        $kas_masuk,
        $kas_keluar,
        $arus_kas_bersih,
        $data_snapshot
    );
    mysqli_stmt_execute($stmt);
    $id_laporan = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Laporan keuangan berhasil diterbitkan.', [
        'id_laporan' => $id_laporan,
        'laporan' => $laporan
    ]);

} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log('[TERBITKAN LAPORAN KEUANGAN] ' . $error->getMessage());
    kirim_json(false, 'Gagal menerbitkan laporan keuangan.', null, 500);
}
