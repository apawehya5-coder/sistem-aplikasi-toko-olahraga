<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/pembayaran.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];
$id_transaksi = filter_var(
    $_POST['id_transaksi'] ?? null,
    FILTER_VALIDATE_INT
);

if (!$id_transaksi || $id_transaksi <= 0) {
    kirim_json(false, 'ID transaksi tidak valid.', null, 422);
}

if (!isset($_FILES['bukti_pembayaran'])) {
    kirim_json(false, 'Silakan pilih bukti pembayaran.', null, 422);
}

$file = $_FILES['bukti_pembayaran'];

if ($file['error'] !== UPLOAD_ERR_OK) {
    if ($file['error'] === UPLOAD_ERR_NO_FILE) {
        $pesan = 'Silakan pilih bukti pembayaran.';
    } elseif (in_array(
        $file['error'],
        [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE],
        true
    )) {
        $pesan = 'Ukuran bukti pembayaran maksimal 2 MB.';
    } else {
        $pesan = 'Upload bukti pembayaran gagal. Silakan coba kembali.';
    }

    kirim_json(false, $pesan, null, 422);
}

if ($file['size'] <= 0 || $file['size'] > 2 * 1024 * 1024) {
    kirim_json(false, 'Ukuran bukti harus lebih dari 0 dan maksimal 2 MB.', null, 422);
}

if (!is_uploaded_file($file['tmp_name'])) {
    kirim_json(false, 'File bukti pembayaran tidak valid.', null, 422);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);
$tipeDiizinkan = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
];

if (!isset($tipeDiizinkan[$mime])) {
    kirim_json(false, 'Bukti harus berupa gambar JPG, JPEG, PNG, atau WEBP.', null, 422);
}

$ekstensi = $tipeDiizinkan[$mime];
$folder = dirname(__DIR__, 2) . '/uploads/payment-proofs';
$tujuan = null;
$transaksiDimulai = false;
$pesanValidasi = null;
$kodeValidasi = 400;

try {
    if (!is_dir($folder) && !mkdir($folder, 0755, true)) {
        throw new RuntimeException('Folder penyimpanan bukti gagal dibuat.');
    }

    mysqli_begin_transaction($koneksi);
    $transaksiDimulai = true;

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT pb.id_pembayaran,
                pb.metode,
                pb.status_pembayaran,
                pb.konfirmasi_pelanggan,
                pb.status_verifikasi,
                pb.bukti_pembayaran
         FROM pembayaran pb
         INNER JOIN transaksi t ON pb.id_transaksi = t.id_transaksi
         INNER JOIN pelanggan pl ON t.id_pelanggan = pl.id_pelanggan
         WHERE t.id_transaksi = ?
           AND t.jenis_transaksi = 'online'
           AND pl.id_user = ?
         ORDER BY pb.id_pembayaran DESC
         LIMIT 1
         FOR UPDATE"
    );

    if (!$stmt) {
        throw new RuntimeException(mysqli_error($koneksi));
    }

    mysqli_stmt_bind_param($stmt, 'ii', $id_transaksi, $id_user);

    if (!mysqli_stmt_execute($stmt)) {
        throw new RuntimeException(mysqli_stmt_error($stmt));
    }

    $pembayaran = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$pembayaran) {
        $pesanValidasi = 'Pembayaran pesanan online tidak ditemukan.';
        $kodeValidasi = 404;
        throw new RuntimeException('Pembayaran pesanan online tidak ditemukan.');
    }

    if (
        !in_array($pembayaran['metode'], ['transfer', 'qris', 'ewallet'], true) ||
        $pembayaran['status_pembayaran'] !== 'pending' ||
        $pembayaran['status_verifikasi'] === 'disetujui'
    ) {
        $pesanValidasi = 'Pembayaran sudah lunas atau tidak dapat diubah.';
        throw new RuntimeException('Pembayaran sudah lunas atau tidak dapat diubah.');
    }

    $sudahAdaKonfirmasiDenganBukti =
        (int) $pembayaran['konfirmasi_pelanggan'] === 1 &&
        !empty($pembayaran['bukti_pembayaran']) &&
        $pembayaran['status_verifikasi'] !== 'ditolak';

    if ($sudahAdaKonfirmasiDenganBukti) {
        $pesanValidasi = 'Bukti pembayaran sudah dikirim dan sedang menunggu pemeriksaan admin.';
        $kodeValidasi = 409;
        throw new RuntimeException('Bukti pembayaran sudah dikirim dan sedang menunggu pemeriksaan admin.');
    }

    $namaFile = 'bukti_' . (int) $id_transaksi . '_' .
        bin2hex(random_bytes(12)) . '.' . $ekstensi;
    $tujuan = $folder . DIRECTORY_SEPARATOR . $namaFile;

    if (!move_uploaded_file($file['tmp_name'], $tujuan)) {
        throw new RuntimeException('Gagal menyimpan bukti pembayaran.');
    }

    $lokasiDatabase = 'uploads/payment-proofs/' . $namaFile;
    $id_pembayaran = (int) $pembayaran['id_pembayaran'];
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE pembayaran
         SET bukti_pembayaran = ?,
             konfirmasi_pelanggan = 1,
             tanggal_konfirmasi = NOW(),
             status_verifikasi = 'menunggu',
             catatan_admin = NULL
         WHERE id_pembayaran = ?
           AND status_pembayaran = 'pending'
           AND status_verifikasi <> 'disetujui'
           AND (
                konfirmasi_pelanggan = 0
                OR status_verifikasi = 'ditolak'
                OR (
                    konfirmasi_pelanggan = 1
                    AND status_verifikasi = 'menunggu'
                    AND (bukti_pembayaran IS NULL OR bukti_pembayaran = '')
                )
           )"
    );

    if (!$stmt) {
        throw new RuntimeException(mysqli_error($koneksi));
    }

    mysqli_stmt_bind_param($stmt, 'si', $lokasiDatabase, $id_pembayaran);

    if (
        !mysqli_stmt_execute($stmt) ||
        mysqli_stmt_affected_rows($stmt) !== 1
    ) {
        $pesanError = mysqli_stmt_error($stmt);
        mysqli_stmt_close($stmt);
        throw new RuntimeException(
            $pesanError ?: 'Pembayaran berubah. Muat ulang halaman dan coba kembali.'
        );
    }

    mysqli_stmt_close($stmt);

    if (!mysqli_commit($koneksi)) {
        throw new RuntimeException('Perubahan bukti pembayaran gagal disimpan.');
    }

    $transaksiDimulai = false;

    if (!empty($pembayaran['bukti_pembayaran'])) {
        $fileLama = path_bukti_pembayaran_aman(
            $pembayaran['bukti_pembayaran']
        );

        if ($fileLama && !unlink($fileLama)) {
            error_log('Gagal menghapus bukti pembayaran lama: ' . $fileLama);
        }
    }

    kirim_json(true, 'Bukti pembayaran berhasil dikirim. Menunggu verifikasi Admin Online.', [
        'id_transaksi' => (int) $id_transaksi,
        'status_pembayaran' => 'pending',
        'status_verifikasi' => 'menunggu',
        'konfirmasi_pelanggan' => 1
    ]);
} catch (Throwable $error) {
    if ($transaksiDimulai) {
        mysqli_rollback($koneksi);
    }

    error_log($error->getMessage());

    if ($tujuan && is_file($tujuan) && !unlink($tujuan)) {
        error_log('Gagal membersihkan file bukti sementara: ' . $tujuan);
    }

    kirim_json(
        false,
        $pesanValidasi ?? 'Gagal mengunggah bukti pembayaran. Silakan coba kembali.',
        null,
        $kodeValidasi
    );
}
