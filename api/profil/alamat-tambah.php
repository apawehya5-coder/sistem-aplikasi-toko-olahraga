<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];

$label = trim($input['label_alamat'] ?? '');
$nama = trim($input['nama_penerima'] ?? '');
$telepon = trim($input['no_telp'] ?? '');
$alamat = trim($input['alamat_lengkap'] ?? '');
$kota = trim($input['kota'] ?? '');
$provinsi = trim($input['provinsi'] ?? '');
$kodePos = trim($input['kode_pos'] ?? '');
$utama = !empty($input['is_utama']) ? 1 : 0;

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
    kirim_json(false, 'Ada data alamat yang melebihi batas karakter.', null, 400);
}

// Cari ID pelanggan berdasarkan akun yang sedang login.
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
    // Jika ini alamat pertama, otomatis jadikan alamat utama.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT COUNT(*) AS total
         FROM alamat_pengiriman
         WHERE id_pelanggan = ?
         FOR UPDATE"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_pelanggan);
    mysqli_stmt_execute($stmt);
    $jumlahAlamat = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if ((int) $jumlahAlamat['total'] === 0) {
        $utama = 1;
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
        "INSERT INTO alamat_pengiriman
         (id_pelanggan, label_alamat, nama_penerima, no_telp,
          alamat_lengkap, kota, provinsi, kode_pos, is_utama)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    mysqli_stmt_bind_param(
        $stmt,
        'isssssssi',
        $id_pelanggan,
        $label,
        $nama,
        $telepon,
        $alamat,
        $kota,
        $provinsi,
        $kodePos,
        $utama
    );

    $berhasil = mysqli_stmt_execute($stmt);

if (!$berhasil) {
    mysqli_stmt_close($stmt);
    throw new Exception('Gagal menyimpan alamat.');
}

$idAlamat = mysqli_insert_id($koneksi);    
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Alamat berhasil ditambahkan.', [
        'id_alamat' => $idAlamat,
        'is_utama' => $utama
    ]);

} catch (Throwable $e) {
    mysqli_rollback($koneksi);
    error_log($e->getMessage());
    kirim_json(false, 'Gagal menambahkan alamat.', null, 500);
}