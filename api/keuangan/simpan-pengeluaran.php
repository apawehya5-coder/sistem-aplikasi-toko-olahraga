<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['Keuangan']);

$input = ambil_input_json();

$tanggal = trim(ambil_teks($input, 'tanggal'));
$kategori = trim(ambil_teks($input, 'kategori_pengeluaran'));
$keterangan = trim(ambil_teks($input, 'keterangan'));
$jumlah = (float) ($input['jumlah'] ?? 0);

if (
    $tanggal === '' ||
    $kategori === '' ||
    $keterangan === '' ||
    $jumlah <= 0
) {
    kirim_json(false, 'Semua data wajib diisi dengan benar.', null, 400);
}

$tanggalObj = DateTime::createFromFormat('Y-m-d', $tanggal);

if (!$tanggalObj || $tanggalObj->format('Y-m-d') !== $tanggal) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 400);
}

$kategoriValid = [
    'pembayaran gaji karyawan',
    'pembelian stok barang',
    'biaya operasional'
];

if (!in_array($kategori, $kategoriValid, true)) {
    kirim_json(false, 'Kategori pengeluaran tidak valid.', null, 400);
}

$id_user = (int) $user['id_user'];

$stmt = mysqli_prepare(
    $koneksi,
    "INSERT INTO pengeluaran
        (id_user, tanggal, kategori_pengeluaran, keterangan, jumlah)
     VALUES (?, ?, ?, ?, ?)"
);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan penyimpanan pengeluaran.', null, 500);
}

mysqli_stmt_bind_param(
    $stmt,
    'isssd',
    $id_user,
    $tanggal,
    $kategori,
    $keterangan,
    $jumlah
);

$berhasil = mysqli_stmt_execute($stmt);
$id_pengeluaran = mysqli_insert_id($koneksi);

mysqli_stmt_close($stmt);

if (!$berhasil) {
    kirim_json(false, 'Gagal menyimpan pengeluaran.', null, 500);
}

kirim_json(true, 'Pengeluaran berhasil disimpan.', [
    'id_pengeluaran' => $id_pengeluaran
]);