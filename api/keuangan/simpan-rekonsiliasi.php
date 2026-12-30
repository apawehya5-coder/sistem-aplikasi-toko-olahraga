<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['Keuangan']);
$input = ambil_input_json();

$idPembayaranInput = $input['id_pembayaran'] ?? null;
$id_pembayaran = is_string($idPembayaranInput) || is_int($idPembayaranInput)
    ? filter_var($idPembayaranInput, FILTER_VALIDATE_INT)
    : false;
$catatan = trim(ambil_teks($input, 'catatan'));

if ($id_pembayaran === false || $id_pembayaran <= 0) {
    kirim_json(false, 'ID pembayaran tidak valid.', null, 422);
}

mysqli_begin_transaction($koneksi);

try {
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            p.id_transaksi,
            p.jumlah_bayar,
            p.status_pembayaran,
            p.status_verifikasi,
            t.total,
            t.status_transaksi,
            (p.jumlah_bayar = t.total) AS nominal_sesuai
         FROM pembayaran p
         INNER JOIN transaksi t
            ON p.id_transaksi = t.id_transaksi
         WHERE p.id_pembayaran = ?
         FOR UPDATE"
    );
    mysqli_stmt_bind_param($stmt, 'i', $id_pembayaran);
    mysqli_stmt_execute($stmt);
    $pembayaran = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$pembayaran) {
        mysqli_rollback($koneksi);
        kirim_json(false, 'Pembayaran tidak ditemukan.', null, 404);
    }

    $id_transaksi = (int) $pembayaran['id_transaksi'];
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_pembayaran
         FROM pembayaran
         WHERE id_transaksi = ?
         ORDER BY id_pembayaran DESC
         LIMIT 1
         FOR UPDATE"
    );
    mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);
    mysqli_stmt_execute($stmt);
    $pembayaranTerbaru = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (
        !$pembayaranTerbaru ||
        (int) $pembayaranTerbaru['id_pembayaran'] !== $id_pembayaran
    ) {
        mysqli_rollback($koneksi);
        kirim_json(
            false,
            'Pembayaran bukan catatan terbaru. Muat ulang daftar transaksi.',
            null,
            409
        );
    }

    if (
        $pembayaran['status_transaksi'] === 'dibatalkan' ||
        $pembayaran['status_verifikasi'] === 'ditolak'
    ) {
        $status_pemeriksaan = 'bermasalah';
    } elseif (
        $pembayaran['status_pembayaran'] !== 'lunas' ||
        $pembayaran['status_verifikasi'] !== 'disetujui'
    ) {
        $status_pemeriksaan = 'belum diterima';
    } elseif ((int) $pembayaran['nominal_sesuai'] === 1) {
        $status_pemeriksaan = 'sesuai';
    } else {
        $status_pemeriksaan = 'selisih';
    }

    if (
        in_array($status_pemeriksaan, ['selisih', 'bermasalah'], true) &&
        $catatan === ''
    ) {
        mysqli_rollback($koneksi);
        kirim_json(
            false,
            'Catatan wajib diisi untuk pembayaran bermasalah atau berselisih.',
            ['status_pemeriksaan' => $status_pemeriksaan],
            422
        );
    }

    $id_user = (int) $user['id_user'];
    $nominal_transaksi = $pembayaran['total'];
    $nominal_pembayaran = $pembayaran['jumlah_bayar'];
    $catatanSimpan = $catatan === '' ? null : $catatan;

    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO rekonsiliasi_keuangan
            (id_pembayaran, id_user, nominal_transaksi,
             nominal_pembayaran, status_pemeriksaan, catatan)
         VALUES (?, ?, ?, ?, ?, ?)"
    );
    mysqli_stmt_bind_param(
        $stmt,
        'iissss',
        $id_pembayaran,
        $id_user,
        $nominal_transaksi,
        $nominal_pembayaran,
        $status_pemeriksaan,
        $catatanSimpan
    );
    mysqli_stmt_execute($stmt);
    $id_rekonsiliasi = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Hasil rekonsiliasi berhasil dicatat.', [
        'id_rekonsiliasi' => $id_rekonsiliasi,
        'id_pembayaran' => $id_pembayaran,
        'status_pemeriksaan' => $status_pemeriksaan,
        'nominal_transaksi' => (float) $nominal_transaksi,
        'nominal_pembayaran' => (float) $nominal_pembayaran
    ]);

} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log('[REKONSILIASI KEUANGAN] ' . $error->getMessage());
    kirim_json(false, 'Gagal menyimpan hasil rekonsiliasi.', null, 500);
}
