<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);

$id_user = (int) $user['id_user'];

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        id_notifikasi,
        id_transaksi,
        judul,
        pesan,
        tipe,
        sudah_dibaca,
        created_at
    FROM notifikasi
    WHERE id_user = ?
    ORDER BY created_at DESC, id_notifikasi DESC
    LIMIT 20"
);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan data notifikasi.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $id_user);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal mengambil notifikasi.', null, 500);
}

$result = mysqli_stmt_get_result($stmt);

$daftar_notifikasi = [];
$belum_dibaca = 0;

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_notifikasi'] = (int) $row['id_notifikasi'];
    $row['id_transaksi'] = $row['id_transaksi'] !== null
        ? (int) $row['id_transaksi']
        : null;
    $row['sudah_dibaca'] = (int) $row['sudah_dibaca'];

    if ($row['sudah_dibaca'] === 0) {
        $belum_dibaca++;
    }

    $daftar_notifikasi[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Notifikasi berhasil diambil.', [
    'items' => $daftar_notifikasi,
    'jumlah_belum_dibaca' => $belum_dibaca
]);
