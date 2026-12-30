<?php
/** POST: login dengan username ATAU email. */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$input = ambil_input_json();

$identitas = trim(ambil_teks($input, 'identitas'));
$password  = ambil_teks($input, 'password');

if ($identitas === '' || $password === '') {
    kirim_json(false, 'Username/email dan password wajib diisi.', null, 422);
}

$stmt = mysqli_prepare($koneksi,
    'SELECT id_user, nama, username, password, email, role, status
     FROM users
     WHERE username = ? OR email = ?
     ORDER BY (username = ?) DESC
     LIMIT 1');
mysqli_stmt_bind_param($stmt, 'sss', $identitas, $identitas, $identitas);
mysqli_stmt_execute($stmt);
$user = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

// Pesan sengaja sama, agar orang tidak bisa menebak username mana yang terdaftar
if (!$user || !password_verify($password, $user['password'])) {
    kirim_json(false, 'Username/email atau password salah.', null, 401);
}
if ($user['status'] !== 'on') {
    kirim_json(false, 'Akun Anda dinonaktifkan.', null, 403);
}
if (!isset(DAFTAR_ROLE[$user['role']])) {
    kirim_json(false, 'Role akun tidak dikenali.', null, 403);
}

session_regenerate_id(true); // ganti ID session saat login (cegah session fixation)
$_SESSION['id_user'] = (int) $user['id_user'];

kirim_json(true, 'Login berhasil.', data_publik($user));
