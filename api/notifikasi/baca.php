<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$input = json_decode(file_get_contents('php://input'), true);

$id_notifikasi = filter_var(
    $input['id_notifikasi'] ?? null,
    FILTER_VALIDATE_INT
);

if (!$id_notifikasi || $id_notifikasi <= 0) {
    kirim_json(false, 'ID notifikasi tidak valid.', null, 400);
}

// Pastikan notifikasi benar-benar milik pelanggan yang login.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_notifikasi
     FROM notifikasi
     WHERE id_notifikasi = ?
       AND id_user = ?
     LIMIT 1"
);

if (!$stmt) {
    kirim_json(false, 'Gagal memeriksa notifikasi.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'ii', $id_notifikasi, $id_user);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$notifikasi = mysqli_fetch_assoc($result);

mysqli_stmt_close($stmt);

if (!$notifikasi) {
    kirim_json(false, 'Notifikasi tidak ditemukan.', null, 404);
}

// Tandai sudah dibaca.
$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE notifikasi
     SET sudah_dibaca = 1
     WHERE id_notifikasi = ?
       AND id_user = ?"
);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan perubahan notifikasi.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'ii', $id_notifikasi, $id_user);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal memperbarui notifikasi.', null, 500);
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Notifikasi berhasil ditandai sudah dibaca.');
