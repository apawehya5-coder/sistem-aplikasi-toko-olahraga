<?php
/**
 * Membuat akun petugas (admin, kasir, dll). HANYA bisa dijalankan dari terminal:
 *   C:\xampp\php\php.exe database\buat_akun.php
 * Password diketik sendiri (tidak ada password bawaan) dan disimpan sebagai hash.
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Hanya untuk terminal.');
}

require_once __DIR__ . '/../config/koneksi.php';
require_once __DIR__ . '/../includes/roles.php';

function tanya($teks)
{
    echo $teks . ': ';
    return trim((string) fgets(STDIN));
}

$role_petugas = array_values(array_diff(array_keys(DAFTAR_ROLE), ['pelanggan']));

echo "Pilih role:\n";
foreach ($role_petugas as $i => $r) {
    echo '  ' . ($i + 1) . '. ' . DAFTAR_ROLE[$r]['label'] . "\n";
}
$pilihan = (int) tanya('Nomor (Enter = 1, Admin)') ?: 1;
if (!isset($role_petugas[$pilihan - 1])) {
    exit("Nomor tidak valid.\n");
}
$role = $role_petugas[$pilihan - 1];

$nama     = tanya('Nama lengkap');
$username = tanya('Username (3-18 karakter)');
$email    = strtolower(tanya('Email'));
$password = tanya('Password (min 8 karakter, akan terlihat saat diketik)');

if ($nama === '' || !preg_match('/^[A-Za-z0-9_.]{3,18}$/', $username)
    || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || strlen($password) < 8 || strlen($password) > 72) {
    exit("Data tidak valid. Periksa nama, username, email, dan panjang password.\n");
}

$stmt = mysqli_prepare($koneksi, 'SELECT id_user FROM users WHERE username = ? OR email = ?');
mysqli_stmt_bind_param($stmt, 'ss', $username, $email);
mysqli_stmt_execute($stmt);
if (mysqli_fetch_assoc(mysqli_stmt_get_result($stmt))) {
    exit("Username atau email sudah dipakai.\n");
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = mysqli_prepare($koneksi,
    "INSERT INTO users (nama, username, password, role, email, status) VALUES (?, ?, ?, ?, ?, 'on')");
mysqli_stmt_bind_param($stmt, 'sssss', $nama, $username, $hash, $role, $email);

try {
    mysqli_stmt_execute($stmt);
} catch (mysqli_sql_exception $e) {
    exit('Gagal: ' . $e->getMessage() . "\nSudahkah file 001_tambah_role_admin_online.sql dijalankan?\n");
}

echo "Akun {$username} ({$role}) berhasil dibuat.\n";
