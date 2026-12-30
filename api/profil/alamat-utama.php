<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_alamat = filter_var($input['id_alamat'] ?? null, FILTER_VALIDATE_INT);

if (!$id_alamat || $id_alamat <= 0) {
    kirim_json(false, 'ID alamat tidak valid.', null, 400);
}

// Ambil ID pelanggan
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_pelanggan FROM pelanggan WHERE id_user = ? LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$pelanggan = mysqli_fetch_assoc($result);

mysqli_stmt_close($stmt);

if (!$pelanggan) {
    kirim_json(false, 'Data pelanggan tidak ditemukan.', null, 404);
}

$id_pelanggan = (int) $pelanggan['id_pelanggan'];

mysqli_begin_transaction($koneksi);

try {
    // Pastikan alamat milik pelanggan yang sedang login
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_alamat
         FROM alamat_pengiriman
         WHERE id_alamat = ? AND id_pelanggan = ?
         FOR UPDATE"
    );

    mysqli_stmt_bind_param($stmt, 'ii', $id_alamat, $id_pelanggan);
    mysqli_stmt_execute($stmt);

    $result = mysqli_stmt_get_result($stmt);
    $alamat = mysqli_fetch_assoc($result);

    mysqli_stmt_close($stmt);

    if (!$alamat) {
        throw new Exception('Alamat tidak ditemukan.');
    }

    // Jadikan semua alamat pelanggan bukan alamat utama
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE alamat_pengiriman
         SET is_utama = 0
         WHERE id_pelanggan = ?"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_pelanggan);

    if (!mysqli_stmt_execute($stmt)) {
        mysqli_stmt_close($stmt);
        throw new Exception('Gagal memperbarui alamat utama.');
    }

    mysqli_stmt_close($stmt);

    // Jadikan alamat yang dipilih sebagai alamat utama
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE alamat_pengiriman
         SET is_utama = 1
         WHERE id_alamat = ? AND id_pelanggan = ?"
    );

    mysqli_stmt_bind_param($stmt, 'ii', $id_alamat, $id_pelanggan);

    if (!mysqli_stmt_execute($stmt)) {
        mysqli_stmt_close($stmt);
        throw new Exception('Gagal menetapkan alamat utama.');
    }

    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Alamat utama berhasil diperbarui.');

} catch (Throwable $e) {
    mysqli_rollback($koneksi);
    error_log($e->getMessage());

    $status = $e->getMessage() === 'Alamat tidak ditemukan.' ? 404 : 500;

    kirim_json(
        false,
        $status === 404 ? $e->getMessage() : 'Gagal memperbarui alamat utama.',
        null,
        $status
    );
}
