<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['admin online']);

$data = ambil_input_json();

$id_transaksi = (int) ($data['id_transaksi'] ?? 0);
$status_baru = trim($data['status_transaksi'] ?? '');
$no_resi = trim($data['no_resi'] ?? '');

$status_diizinkan = ['diproses', 'dikirim', 'selesai'];

if ($id_transaksi <= 0 || !in_array($status_baru, $status_diizinkan, true)) {
    kirim_json(false, 'Data pesanan atau status tidak valid.', null, 400);
}

mysqli_begin_transaction($koneksi);

try {
    // Ambil pesanan dan kunci transaksi.
    $stmt = mysqli_prepare($koneksi, "
        SELECT
            t.id_transaksi,
            t.id_pelanggan,
            t.status_transaksi,
            t.no_resi,
            pl.id_user
        FROM transaksi t
        INNER JOIN pelanggan pl
            ON pl.id_pelanggan = t.id_pelanggan
        WHERE t.id_transaksi = ?
          AND t.jenis_transaksi = 'online'
        LIMIT 1
        FOR UPDATE
    ");

    mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);
    mysqli_stmt_execute($stmt);

    $pesanan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$pesanan) {
        throw new Exception('Pesanan tidak ditemukan.');
    }

    $id_user_pelanggan = (int) $pesanan['id_user'];

    if ($id_user_pelanggan <= 0) {
        throw new Exception('Akun pelanggan tidak ditemukan.');
    }

    // Periksa pembayaran terbaru.
    $stmt = mysqli_prepare($koneksi, "
        SELECT status_pembayaran, status_verifikasi
        FROM pembayaran
        WHERE id_transaksi = ?
        ORDER BY id_pembayaran DESC
        LIMIT 1
    ");

    mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);
    mysqli_stmt_execute($stmt);

    $pembayaran = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (
        !$pembayaran ||
        $pembayaran['status_pembayaran'] !== 'lunas' ||
        $pembayaran['status_verifikasi'] !== 'disetujui'
    ) {
        throw new Exception('Pesanan belum memiliki pembayaran yang lunas dan disetujui.');
    }

    // Validasi alur status.
    $alur_status = [
        'transaksi berhasil' => 'diproses',
        'diproses' => 'dikirim',
        'dikirim' => 'selesai'
    ];

    $status_lama = $pesanan['status_transaksi'];

    if (
        !isset($alur_status[$status_lama]) ||
        $alur_status[$status_lama] !== $status_baru
    ) {
        throw new Exception('Perubahan status tidak sesuai alur pesanan.');
    }

    // Validasi nomor resi.
    if ($status_baru === 'dikirim') {
        if ($no_resi === '') {
            throw new Exception('Nomor resi wajib diisi saat pesanan dikirim.');
        }

        if (strlen($no_resi) > 100) {
            throw new Exception('Nomor resi maksimal 100 karakter.');
        }
    } else {
        $no_resi = $pesanan['no_resi'];
    }

    // Update status pesanan.
    $stmt = mysqli_prepare($koneksi, "
        UPDATE transaksi
        SET status_transaksi = ?,
            no_resi = ?
        WHERE id_transaksi = ?
          AND jenis_transaksi = 'online'
          AND status_transaksi = ?
    ");

    mysqli_stmt_bind_param(
        $stmt,
        'ssis',
        $status_baru,
        $no_resi,
        $id_transaksi,
        $status_lama
    );

    if (!mysqli_stmt_execute($stmt)) {
        mysqli_stmt_close($stmt);
        throw new Exception('Gagal memperbarui status pesanan.');
    }

    if (mysqli_stmt_affected_rows($stmt) !== 1) {
        mysqli_stmt_close($stmt);
        throw new Exception('Status pesanan berubah. Muat ulang data.');
    }

    mysqli_stmt_close($stmt);

    // Siapkan notifikasi sesuai status baru.
    $judul = '';
    $pesan = '';

    switch ($status_baru) {
        case 'diproses':
            $judul = 'Pesanan sedang diproses';
            $pesan = 'Pesanan kamu sedang disiapkan oleh Admin Online.';
            break;

        case 'dikirim':
            $judul = 'Pesanan telah dikirim';
            $pesan = 'Pesanan kamu telah dikirim. Nomor resi: ' . $no_resi;
            break;

        case 'selesai':
            $judul = 'Pesanan telah selesai';
            $pesan = 'Pesanan kamu telah selesai. Terima kasih sudah berbelanja!';
            break;
    }

    // Simpan notifikasi untuk pelanggan.
    $tipe = 'pengiriman';

    $stmt = mysqli_prepare($koneksi, "
        INSERT INTO notifikasi
            (id_user, id_transaksi, judul, pesan, tipe)
        VALUES (?, ?, ?, ?, ?)
    ");

    mysqli_stmt_bind_param(
        $stmt,
        'iisss',
        $id_user_pelanggan,
        $id_transaksi,
        $judul,
        $pesan,
        $tipe
    );

    if (!mysqli_stmt_execute($stmt)) {
        mysqli_stmt_close($stmt);
        throw new Exception('Gagal membuat notifikasi pelanggan.');
    }

    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Status pesanan berhasil diperbarui dan notifikasi pelanggan berhasil dibuat.', [
        'id_transaksi' => $id_transaksi,
        'status_transaksi' => $status_baru,
        'no_resi' => $no_resi
    ]);

} catch (Throwable $e) {
    mysqli_rollback($koneksi);

    $pesan = $e->getMessage();

    if ($pesan === '') {
        error_log($e->getMessage());
        $pesan = 'Terjadi kesalahan saat memperbarui pesanan.';
    }

    kirim_json(false, $pesan, null, 400);
}
