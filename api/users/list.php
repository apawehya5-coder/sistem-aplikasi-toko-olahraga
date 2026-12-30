<?php
/**
 * API: Menampilkan daftar user.
 * Hak akses: Admin/Pemilik.
 */

require_once __DIR__ . '/../../includes/bootstrap.php';

// Hanya Admin/Pemilik yang boleh mengakses.
wajib_role($koneksi, ['admin']);

// Endpoint ini hanya menerima GET.
wajib_metode('GET');

// Ambil data user tanpa menyertakan kolom password.
$query = "
    SELECT
        id_user,
        nama,
        username,
        email,
        no_telp,
        role,
        status
    FROM users
    ORDER BY id_user DESC
";

$result = mysqli_query($koneksi, $query);

$daftar_user = [];

while ($user = mysqli_fetch_assoc($result)) {
    $daftar_user[] = [
        'id_user'    => (int) $user['id_user'],
        'is_me' => (int) $user['id_user'] === (int) $_SESSION['id_user'],
        'nama'       => $user['nama'],
        'username'   => $user['username'],
        'email'      => $user['email'],
        'no_telp'    => $user['no_telp'],
        'role'       => $user['role'],
        'role_label' => DAFTAR_ROLE[$user['role']]['label'],
        'status'     => $user['status'],
        'status_label' => $user['status'] === 'on'
            ? 'Aktif'
            : 'Nonaktif'
    ];
}

kirim_json(
    true,
    'Daftar user berhasil diambil.',
    $daftar_user
);
