<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

// Ambil data akun dan data pelanggan.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        u.id_user,
        u.nama,
        u.username,
        u.email,
        u.no_telp,
        p.id_pelanggan
     FROM users u
     LEFT JOIN pelanggan p ON p.id_user = u.id_user
     WHERE u.id_user = ?
     LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$profil = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$profil) {
    kirim_json(false, 'Data profil tidak ditemukan.', null, 404);
}

// Ambil alamat milik pelanggan.
$alamat = [];

if (!empty($profil['id_pelanggan'])) {
    $id_pelanggan = (int) $profil['id_pelanggan'];

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            id_alamat,
            label_alamat,
            nama_penerima,
            no_telp,
            alamat_lengkap,
            kota,
            provinsi,
            kode_pos,
            is_utama
         FROM alamat_pengiriman
         WHERE id_pelanggan = ?
         ORDER BY is_utama DESC, id_alamat DESC"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_pelanggan);
    mysqli_stmt_execute($stmt);

    $result = mysqli_stmt_get_result($stmt);

    while ($row = mysqli_fetch_assoc($result)) {
        $alamat[] = $row;
    }

    mysqli_stmt_close($stmt);
}

kirim_json(true, 'Data profil berhasil diambil.', [
    'profil' => $profil,
    'alamat' => $alamat
]);
