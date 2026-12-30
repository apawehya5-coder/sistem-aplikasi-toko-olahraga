<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$admin = wajib_role($koneksi, ['admin']);

$data = ambil_input_json();

$id_user = (int) ($data['id_user'] ?? 0);
$status_baru = trim(ambil_teks($data, 'status'));

if ($id_user <= 0 || !in_array($status_baru, ['on', 'off'], true)) {
    kirim_json(false, 'Data user atau status tidak valid.', null, 422);
}

if ((int) $admin['id_user'] === $id_user && $status_baru === 'off') {
    kirim_json(false, 'Kamu tidak bisa menonaktifkan akun yang sedang digunakan.', null, 403);
}

$stmt = mysqli_prepare(
    $koneksi,
    'SELECT id_user, role, status FROM users WHERE id_user = ? LIMIT 1'
);
mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);
$user = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$user) {
    kirim_json(false, 'User tidak ditemukan.', null, 404);
}

if (
    $user['role'] === 'admin' &&
    $user['status'] === 'on' &&
    $status_baru === 'off'
) {
    $cek = mysqli_query(
        $koneksi,
        "SELECT COUNT(*) AS total FROM users
         WHERE role = 'admin' AND status = 'on'"
    );
    $jumlahAdmin = (int) mysqli_fetch_assoc($cek)['total'];

    if ($jumlahAdmin <= 1) {
        kirim_json(false, 'Tidak bisa menonaktifkan satu-satunya Admin/Pemilik aktif.', null, 409);
    }
}

$stmt = mysqli_prepare(
    $koneksi,
    'UPDATE users SET status = ? WHERE id_user = ?'
);
mysqli_stmt_bind_param($stmt, 'si', $status_baru, $id_user);
mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

$pesan = $status_baru === 'on'
    ? 'Akun user berhasil diaktifkan.'
    : 'Akun user berhasil dinonaktifkan.';

kirim_json(true, $pesan);
