<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];

$passwordLama = (string) ($input['password_lama'] ?? '');
$passwordBaru = (string) ($input['password_baru'] ?? '');
$konfirmasi = (string) ($input['konfirmasi_password'] ?? '');

if ($passwordLama === '' || $passwordBaru === '' || $konfirmasi === '') {
    kirim_json(false, 'Semua kolom password wajib diisi.', null, 422);
}

if (strlen($passwordBaru) < 6) {
    kirim_json(false, 'Password baru minimal 6 karakter.', null, 422);
}

if ($passwordBaru !== $konfirmasi) {
    kirim_json(false, 'Konfirmasi password tidak cocok.', null, 422);
}

// Ambil password lama dari database
$stmt = mysqli_prepare(
    $koneksi,
    'SELECT password FROM users WHERE id_user = ? LIMIT 1'
);

if (!$stmt) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Terjadi kesalahan pada server.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$dataUser = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$dataUser || !password_verify($passwordLama, $dataUser['password'])) {
    kirim_json(false, 'Password lama salah.', null, 401);
}

if (password_verify($passwordBaru, $dataUser['password'])) {
    kirim_json(false, 'Password baru tidak boleh sama dengan password lama.', null, 422);
}

// Hash password baru
$hashPassword = password_hash($passwordBaru, PASSWORD_DEFAULT);

// Simpan password baru
$stmt = mysqli_prepare(
    $koneksi,
    'UPDATE users SET password = ? WHERE id_user = ?'
);

if (!$stmt) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Gagal memperbarui password.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'si', $hashPassword, $id_user);

$berhasil = mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

if (!$berhasil) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Gagal memperbarui password.', null, 500);
}

kirim_json(true, 'Password berhasil diperbarui.');
