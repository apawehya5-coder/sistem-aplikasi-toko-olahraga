<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_alamat = filter_var($input['id_alamat'] ?? null, FILTER_VALIDATE_INT);

$label = trim($input['label_alamat'] ?? '');
$nama = trim($input['nama_penerima'] ?? '');
$telepon = trim($input['no_telp'] ?? '');
$alamat = trim($input['alamat_lengkap'] ?? '');
$kota = trim($input['kota'] ?? '');
$provinsi = trim($input['provinsi'] ?? '');
$kodePos = trim($input['kode_pos'] ?? '');
$utama = !empty($input['is_utama']) ? 1 : 0;

if (!$id_alamat || $id_alamat <= 0) {
    kirim_json(false, 'ID alamat tidak valid.', null, 400);
}

if (!in_array($label, ['Rumah', 'Kantor', 'Lainnya'], true)) {
    kirim_json(false, 'Label alamat tidak valid.', null, 400);
}

if ($nama === '' || $telepon === '' || $alamat === '' ||
    $kota === '' || $provinsi === '' || $kodePos === '') {
    kirim_json(false, 'Semua kolom alamat wajib diisi.', null, 400);
}

if (strlen($nama) > 100 || strlen($telepon) > 15 ||
    strlen($alamat) > 200 || strlen($kota) > 100 ||
    strlen($provinsi) > 100 || strlen($kodePos) > 10) {
    kirim_json(false, 'Ada data yang melebihi batas karakter.', null, 400);
}

// Cari pelanggan berdasarkan session.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_pelanggan FROM pelanggan
     WHERE id_user = ? LIMIT 1"
);
mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);
$pelanggan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$pelanggan) {
    kirim_json(false, 'Data pelanggan tidak ditemukan.', null, 404);
}

$id_pelanggan = (int) $pelanggan['id_pelanggan'];

mysqli_begin_transaction($koneksi);

try {
    // Pastikan alamat milik pelanggan yang sedang login.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_alamat FROM alamat_pengiriman
         WHERE id_alamat = ? AND id_pelanggan = ?
         FOR UPDATE"
    );
    mysqli_stmt_bind_param($stmt, 'ii', $id_alamat, $id_pelanggan);
    mysqli_stmt_execute($stmt);
    $dataAlamat = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$dataAlamat) {
        throw new Exception('Alamat tidak ditemukan.');
    }

    if ($utama === 1) {
        $stmt = mysqli_prepare(
            $koneksi,
            "UPDATE alamat_pengiriman
             SET is_utama = 0
             WHERE id_pelanggan = ?"
        );
        mysqli_stmt_bind_param($stmt, 'i', $id_pelanggan);
        mysqli_stmt_execute($stmt);
        mysqli_stmt_close($stmt);
    }

    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE alamat_pengiriman
         SET label_alamat = ?, nama_penerima = ?, no_telp = ?,
             alamat_lengkap = ?, kota = ?, provinsi = ?,
             kode_pos = ?, is_utama = ?
         WHERE id_alamat = ? AND id_pelanggan = ?"
    );

    mysqli_stmt_bind_param(
    $stmt,
    'sssssssiii',
    $label,
    $nama,
    $telepon,
    $alamat,
    $kota,
    $provinsi,
    $kodePos,
    $utama,
    $id_alamat,
    $id_pelanggan
);

$berhasil = mysqli_stmt_execute($stmt);
mysqli_stmt_close($stmt);

if (!$berhasil) {
    throw new Exception('Gagal menyimpan perubahan alamat.');
}

mysqli_commit($koneksi);

kirim_json(true, 'Alamat berhasil diperbarui.');

} catch (Throwable $e) {
    mysqli_rollback($koneksi);
    error_log($e->getMessage());

    $status = $e->getMessage() === 'Alamat tidak ditemukan.' ? 404 : 500;

    kirim_json(
        false,
        $status === 404 ? $e->getMessage() : 'Gagal memperbarui alamat.',
        null,
        $status
    );
}