<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['Keuangan']);

$input = ambil_input_json();

$id_pemasukan = (int) ($input['id_pemasukan'] ?? 0);
$tanggal = trim(ambil_teks($input, 'tanggal'));
$kategori = trim(ambil_teks($input, 'kategori_pemasukan'));
$keterangan = trim(ambil_teks($input, 'keterangan'));
$jumlah = (float) ($input['jumlah'] ?? 0);

if (
    $id_pemasukan <= 0 ||
    $tanggal === '' ||
    $kategori === '' ||
    $keterangan === '' ||
    $jumlah <= 0
) {
    kirim_json(false, 'Data pemasukan belum lengkap atau tidak valid.', null, 400);
}

$tanggalObj = DateTime::createFromFormat('Y-m-d', $tanggal);

if (!$tanggalObj || $tanggalObj->format('Y-m-d') !== $tanggal) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 400);
}

$kategoriValid = [
    'laba',
    'penjualan stok barang',
    'pendapatan lain'
];

if (!in_array($kategori, $kategoriValid, true)) {
    kirim_json(false, 'Kategori pemasukan tidak valid.', null, 400);
}

$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE pemasukan
     SET tanggal = ?,
         kategori_pemasukan = ?,
         keterangan = ?,
         jumlah = ?
     WHERE id_pemasukan = ?"
);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan perubahan pemasukan.', null, 500);
}

mysqli_stmt_bind_param(
    $stmt,
    'sssdi',
    $tanggal,
    $kategori,
    $keterangan,
    $jumlah,
    $id_pemasukan
);

$berhasil = mysqli_stmt_execute($stmt);
$terpengaruh = mysqli_stmt_affected_rows($stmt);

mysqli_stmt_close($stmt);

if (!$berhasil) {
    kirim_json(false, 'Gagal mengubah pemasukan.', null, 500);
}

if ($terpengaruh === 0) {
    $cek = mysqli_prepare(
        $koneksi,
        "SELECT id_pemasukan FROM pemasukan WHERE id_pemasukan = ?"
    );

    mysqli_stmt_bind_param($cek, 'i', $id_pemasukan);
    mysqli_stmt_execute($cek);
    $hasil = mysqli_stmt_get_result($cek);
    $ada = mysqli_num_rows($hasil) > 0;
    mysqli_stmt_close($cek);

    if (!$ada) {
        kirim_json(false, 'Data pemasukan tidak ditemukan.', null, 404);
    }
}

kirim_json(true, 'Pemasukan berhasil diperbarui.');