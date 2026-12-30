<?php
/**
 * API: Menambahkan akun user baru.
 * Hak akses: Admin/Pemilik.
 */

require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_role($koneksi, ['admin']);
wajib_metode('POST');

$data = ambil_input_json();

// Ambil data dari frontend.
$nama     = trim(ambil_teks($data, 'nama'));
$username = trim(ambil_teks($data, 'username'));
$email    = trim(ambil_teks($data, 'email'));
$no_telp  = trim(ambil_teks($data, 'no_telp'));
$password = ambil_teks($data, 'password');
$role     = ambil_teks($data, 'role');

// Validasi data wajib.
if (
    $nama === '' ||
    $username === '' ||
    $email === '' ||
    $password === '' ||
    $role === ''
) {
    kirim_json(false, 'Semua data wajib harus diisi.', null, 422);
}

// Validasi panjang username sesuai database.
if (strlen($username) > 18) {
    kirim_json(false, 'Username maksimal 18 karakter.', null, 422);
}

// Validasi email.
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 225) {
    kirim_json(false, 'Format email tidak valid atau terlalu panjang.', null, 422);
}

// Validasi password.
if (strlen($password) < 8) {
    kirim_json(false, 'Password minimal 8 karakter.', null, 422);
}

// Pastikan role sesuai daftar role resmi.
if (!isset(DAFTAR_ROLE[$role])) {
    kirim_json(false, 'Role yang dipilih tidak valid.', null, 422);
}

// Ubah nomor telepon kosong menjadi NULL.
$no_telp = $no_telp === '' ? null : $no_telp;

// Periksa apakah username atau email sudah digunakan.
$stmt = mysqli_prepare(
    $koneksi,
    'SELECT id_user FROM users WHERE username = ? OR email = ? LIMIT 1'
);

mysqli_stmt_bind_param($stmt, 'ss', $username, $email);
mysqli_stmt_execute($stmt);

$duplikat = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if ($duplikat) {
    kirim_json(
        false,
        'Username atau email sudah digunakan.',
        null,
        409
    );
}

// Hash password sebelum disimpan.
$password_hash = password_hash($password, PASSWORD_DEFAULT);

// Akun baru otomatis aktif.
$status = 'on';

// Simpan user ke database.
$stmt = mysqli_prepare(
    $koneksi,
    'INSERT INTO users (nama, username, password, email, no_telp, role, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)'
);

mysqli_stmt_bind_param(
    $stmt,
    'sssssss',
    $nama,
    $username,
    $password_hash,
    $email,
    $no_telp,
    $role,
    $status
);

mysqli_stmt_execute($stmt);

$id_user_baru = mysqli_insert_id($koneksi);
mysqli_stmt_close($stmt);

// Kirim respons ke frontend.
kirim_json(
    true,
    'User berhasil ditambahkan.',
    [
        'id_user'    => $id_user_baru,
        'nama'       => $nama,
        'username'   => $username,
        'email'      => $email,
        'no_telp'    => $no_telp,
        'role'       => $role,
        'role_label' => DAFTAR_ROLE[$role]['label'],
        'status'     => $status,
        'status_label' => 'Aktif'
    ],
    201
);
