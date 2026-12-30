<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];

$nama = trim($input['nama'] ?? '');
$email = trim($input['email'] ?? '');
$no_telp = trim($input['no_telp'] ?? '');

if ($nama === '' || strlen($nama) > 225) {
    kirim_json(false, 'Nama wajib diisi dan maksimal 225 karakter.', null, 400);
}

if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    kirim_json(false, 'Format email tidak valid.', null, 400);
}

if (strlen($email) > 225 || strlen($no_telp) > 15) {
    kirim_json(false, 'Email atau nomor telepon terlalu panjang.', null, 400);
}

mysqli_begin_transaction($koneksi);

try {
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE users
         SET nama = ?, email = ?, no_telp = ?
         WHERE id_user = ?"
    );

    mysqli_stmt_bind_param($stmt, 'sssi', $nama, $email, $no_telp, $id_user);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    // Sinkronkan data pelanggan jika barisnya tersedia.
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE pelanggan
         SET nama_pelanggan = ?, email = ?, no_telp = ?
         WHERE id_user = ?"
    );

    mysqli_stmt_bind_param($stmt, 'sssi', $nama, $email, $no_telp, $id_user);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    // Perbarui nama di session agar konsisten.
    $_SESSION['user']['nama'] = $nama;

    mysqli_commit($koneksi);

    kirim_json(true, 'Profil berhasil diperbarui.');

} catch (Throwable $e) {
    mysqli_rollback($koneksi);
    error_log($e->getMessage());
    kirim_json(false, 'Gagal memperbarui profil.', null, 500);
}