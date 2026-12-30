<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$admin = wajib_role($koneksi, ['admin']);

$data = ambil_input_json();

$id_user = (int) ($data['id_user'] ?? 0);
$nama = trim(ambil_teks($data, 'nama'));
$username = trim(ambil_teks($data, 'username'));
$email = trim(ambil_teks($data, 'email'));
$no_telp = trim(ambil_teks($data, 'no_telp'));
$password = ambil_teks($data, 'password');
$role = ambil_teks($data, 'role');

if ($id_user <= 0 || $nama === '' || $username === '' ||
    $email === '' || $role === '') {
    kirim_json(false, 'Lengkapi data wajib dengan benar.', null, 422);
}

if (strlen($username) > 18) {
    kirim_json(false, 'Username maksimal 18 karakter.', null, 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 225) {
    kirim_json(false, 'Format email tidak valid.', null, 422);
}

if ($password !== '' && strlen($password) < 8) {
    kirim_json(false, 'Password minimal 8 karakter.', null, 422);
}

if (!isset(DAFTAR_ROLE[$role])) {
    kirim_json(false, 'Role tidak valid.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    'SELECT id_user, role, status FROM users WHERE id_user = ? LIMIT 1'
);
mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);
$userLama = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$userLama) {
    kirim_json(false, 'User tidak ditemukan.', null, 404);
}

$isMe = (int) $admin['id_user'] === $id_user;

if ($isMe && $role !== $userLama['role']) {
    kirim_json(false, 'Role akun yang sedang digunakan tidak boleh diubah.', null, 403);
}

// Jangan sampai sistem kehilangan satu-satunya Admin/Pemilik aktif.
if (
    $userLama['role'] === 'admin' &&
    $userLama['status'] === 'on' &&
    $role !== 'admin'
) {
    $cek = mysqli_query(
        $koneksi,
        "SELECT COUNT(*) AS total FROM users
         WHERE role = 'admin' AND status = 'on'"
    );
    $jumlahAdmin = (int) mysqli_fetch_assoc($cek)['total'];

    if ($jumlahAdmin <= 1) {
        kirim_json(false, 'Tidak bisa mengubah role satu-satunya Admin/Pemilik aktif.', null, 409);
    }
}

$stmt = mysqli_prepare(
    $koneksi,
    'SELECT id_user FROM users
     WHERE (username = ? OR email = ?) AND id_user <> ?
     LIMIT 1'
);
mysqli_stmt_bind_param($stmt, 'ssi', $username, $email, $id_user);
mysqli_stmt_execute($stmt);
$duplikat = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if ($duplikat) {
    kirim_json(false, 'Username atau email sudah digunakan user lain.', null, 409);
}

$no_telp = $no_telp === '' ? null : $no_telp;

if ($password !== '') {
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = mysqli_prepare(
        $koneksi,
        'UPDATE users
         SET nama = ?, username = ?, email = ?, no_telp = ?,
             password = ?, role = ?
         WHERE id_user = ?'
    );

    mysqli_stmt_bind_param(
        $stmt,
        'ssssssi',
        $nama,
        $username,
        $email,
        $no_telp,
        $passwordHash,
        $role,
        $id_user
    );
} else {
    $stmt = mysqli_prepare(
        $koneksi,
        'UPDATE users
         SET nama = ?, username = ?, email = ?, no_telp = ?, role = ?
         WHERE id_user = ?'
    );

    mysqli_stmt_bind_param(
        $stmt,
        'sssssi',
        $nama,
        $username,
        $email,
        $no_telp,
        $role,
        $id_user
    );
}

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal memperbarui data user.', null, 500);
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Data user berhasil diperbarui.');
