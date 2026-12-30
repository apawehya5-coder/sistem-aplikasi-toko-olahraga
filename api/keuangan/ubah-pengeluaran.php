<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['Keuangan']);

$input = ambil_input_json();

$id_pengeluaran = (int) ($input['id_pengeluaran'] ?? 0);
$tanggal = trim(ambil_teks($input, 'tanggal'));
$kategori = trim(ambil_teks($input, 'kategori_pengeluaran'));
$keterangan = trim(ambil_teks($input, 'keterangan'));
$jumlah = (float) ($input['jumlah'] ?? 0);

if (
    $id_pengeluaran <= 0 ||
    $tanggal === '' ||
    $kategori === '' ||
    $keterangan === '' ||
    $jumlah <= 0
) {
    kirim_json(false, 'Data pengeluaran belum lengkap atau tidak valid.', null, 400);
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

$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE pengeluaran
     SET tanggal = ?,
         kategori_pengeluaran = ?,
         keterangan = ?,
         jumlah = ?
     WHERE id_pengeluaran = ?"
);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan perubahan pengeluaran.', null, 500);
}

mysqli_stmt_bind_param(
    $stmt,
    'sssdi',
    $tanggal,
    $kategori,
    $keterangan,
    $jumlah,
    $id_pengeluaran
);

$berhasil = mysqli_stmt_execute($stmt);
$terpengaruh = mysqli_stmt_affected_rows($stmt);

mysqli_stmt_close($stmt);

if (!$berhasil) {
    kirim_json(false, 'Gagal mengubah pengeluaran.', null, 500);
}

if ($terpengaruh === 0) {
    $cek = mysqli_prepare(
        $koneksi,
        "SELECT id_pengeluaran FROM pengeluaran WHERE id_pengeluaran = ?"
    );

    mysqli_stmt_bind_param($cek, 'i', $id_pengeluaran);
    mysqli_stmt_execute($cek);
    $hasil = mysqli_stmt_get_result($cek);
    $ada = mysqli_num_rows($hasil) > 0;
    mysqli_stmt_close($cek);

    if (!$ada) {
        kirim_json(false, 'Data pengeluaran tidak ditemukan.', null, 404);
    }
}

kirim_json(true, 'Pengeluaran berhasil diperbarui.');
