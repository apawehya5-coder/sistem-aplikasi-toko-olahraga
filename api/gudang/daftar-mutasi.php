<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['staff Gudang']);

// Ambil daftar produk dan kategori
$sql_produk = "
    SELECT
        p.id_produk,
        p.nama_produk,
        p.stok,
        k.nama_kategori
    FROM produk p
    LEFT JOIN kategori k ON p.id_kategori = k.id_kategori
    ORDER BY p.nama_produk ASC
";

$result_produk = mysqli_query($koneksi, $sql_produk);

if (!$result_produk) {
    kirim_json(false, 'Gagal mengambil daftar stok.', null, 500);
}

$produk = [];

while ($row = mysqli_fetch_assoc($result_produk)) {
    $produk[] = $row;
}

// Ambil riwayat mutasi
$sql_riwayat = "
    SELECT
        m.id_mutasi,
        m.tanggal,
        m.jenis_mutasi,
        m.jumlah,
        m.keterangan,
        p.nama_produk,
        u.nama_lengkap AS nama_petugas
    FROM mutasi_stok m
    INNER JOIN produk p ON m.id_produk = p.id_produk
    LEFT JOIN users u ON m.id_user = u.id_user
    ORDER BY m.tanggal DESC, m.id_mutasi DESC
    LIMIT 100
";

$result_riwayat = mysqli_query($koneksi, $sql_riwayat);

if (!$result_riwayat) {
    kirim_json(false, 'Gagal mengambil riwayat mutasi.', null, 500);
}

$riwayat = [];

while ($row = mysqli_fetch_assoc($result_riwayat)) {
    $riwayat[] = $row;
}

kirim_json(true, 'Data stok berhasil dimuat.', [
    'produk' => $produk,
    'riwayat' => $riwayat
]);
