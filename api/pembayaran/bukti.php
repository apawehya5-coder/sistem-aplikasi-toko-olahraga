<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/pembayaran.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['admin online', 'pelanggan']);

$id_pembayaran = filter_var(
    $_GET['id_pembayaran'] ?? null,
    FILTER_VALIDATE_INT
);

if (!$id_pembayaran || $id_pembayaran <= 0) {
    kirim_json(false, 'ID pembayaran tidak valid.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT pb.bukti_pembayaran, pl.id_user
     FROM pembayaran pb
     INNER JOIN transaksi t ON t.id_transaksi = pb.id_transaksi
     LEFT JOIN pelanggan pl ON pl.id_pelanggan = t.id_pelanggan
     WHERE pb.id_pembayaran = ?
     LIMIT 1"
);

if (!$stmt) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Gagal memeriksa akses bukti pembayaran.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $id_pembayaran);
mysqli_stmt_execute($stmt);
$data = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$data) {
    kirim_json(false, 'Bukti pembayaran tidak ditemukan.', null, 404);
}

if (
    $user['role'] === 'pelanggan' &&
    (int) $data['id_user'] !== (int) $user['id_user']
) {
    kirim_json(false, 'Anda tidak memiliki akses ke bukti pembayaran ini.', null, 403);
}

$path = path_bukti_pembayaran_aman($data['bukti_pembayaran']);

if (!$path) {
    kirim_json(false, 'File bukti pembayaran tidak tersedia.', null, 404);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($path);
$tipeDiizinkan = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf'
];

if (!in_array($mime, $tipeDiizinkan, true)) {
    kirim_json(false, 'Jenis file bukti pembayaran tidak didukung.', null, 415);
}

header('Content-Type: ' . $mime);
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store, max-age=0');
header('Content-Length: ' . filesize($path));

if ($mime === 'application/pdf') {
    header('Content-Disposition: attachment; filename="bukti-pembayaran.pdf"');
} else {
    header('Content-Disposition: inline');
}

readfile($path);
