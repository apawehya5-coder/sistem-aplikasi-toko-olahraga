<?php
/** POST: registrasi pelanggan (tabel users + pelanggan dalam satu transaksi). */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$input = ambil_input_json();

$nama     = trim(ambil_teks($input, 'nama'));
$username = trim(ambil_teks($input, 'username'));
$email    = strtolower(trim(ambil_teks($input, 'email')));
$no_hp    = trim(ambil_teks($input, 'no_hp'));
$password = ambil_teks($input, 'password');

// ---------- Validasi di server (validasi di browser bisa dilewati) ----------
if ($nama === '' || mb_strlen($nama) > 225) {
    kirim_json(false, 'Nama wajib diisi (maksimal 225 karakter).', null, 422);
}
if (!preg_match('/^[A-Za-z0-9_.]{3,18}$/', $username)) {
    kirim_json(false, 'Username 3-18 karakter: huruf, angka, titik, atau garis bawah.', null, 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 225) {
    kirim_json(false, 'Format email tidak valid.', null, 422);
}
if (!preg_match('/^(?=.{8,15}$)\+?[0-9]+$/', $no_hp)) {
    kirim_json(false, 'No. HP harus 8-15 karakter angka (boleh diawali +).', null, 422);
}
if (strlen($password) < 6 || strlen($password) > 72) {
    kirim_json(false, 'Password harus 6-72 karakter.', null, 422);
}

// ---------- Cek duplikat ----------
$stmt = mysqli_prepare($koneksi, 'SELECT username, email FROM users WHERE username = ? OR email = ?');
mysqli_stmt_bind_param($stmt, 'ss', $username, $email);
mysqli_stmt_execute($stmt);
$hasil = mysqli_stmt_get_result($stmt);
while ($baris = mysqli_fetch_assoc($hasil)) {
    if (strcasecmp($baris['username'], $username) === 0) {
        kirim_json(false, 'Username sudah digunakan.', null, 409);
    }
    kirim_json(false, 'Email sudah terdaftar.', null, 409);
}
mysqli_stmt_close($stmt);

// ---------- Simpan ----------
$hash = password_hash($password, PASSWORD_DEFAULT);
$role = 'pelanggan'; // ditentukan server, tidak pernah dari input pengguna

mysqli_begin_transaction($koneksi);
try {
    $stmt = mysqli_prepare($koneksi,
        "INSERT INTO users (nama, username, password, role, email, no_telp, status)
         VALUES (?, ?, ?, ?, ?, ?, 'on')");
    mysqli_stmt_bind_param($stmt, 'ssssss', $nama, $username, $hash, $role, $email, $no_hp);
    mysqli_stmt_execute($stmt);
    $id_user = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare($koneksi,
        'INSERT INTO pelanggan (id_user, nama_pelanggan, no_telp, email) VALUES (?, ?, ?, ?)');
    mysqli_stmt_bind_param($stmt, 'isss', $id_user, $nama, $no_hp, $email);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi); // kedua data tersimpan bersama
} catch (mysqli_sql_exception $e) {
    mysqli_rollback($koneksi); // gagal salah satu = batalkan semua
    if ($e->getCode() === 1062) { // duplikat karena dua orang mendaftar bersamaan
        kirim_json(false, 'Username atau email sudah digunakan.', null, 409);
    }
    throw $e;
}

kirim_json(true, 'Registrasi berhasil. Silakan login.', ['username' => $username], 201);
