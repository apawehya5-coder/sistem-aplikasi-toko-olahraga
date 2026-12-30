<?php
/**
 * POST: Pelanggan memberikan rating dan ulasan produk.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_detail = (int) ($input['id_detail'] ?? 0);
$rating = (int) ($input['rating'] ?? 0);
$ulasan = trim(ambil_teks($input, 'ulasan'));

if ($id_detail <= 0 || $rating < 1 || $rating > 5 || $ulasan === '') {
    kirim_json(false, 'Detail produk, rating 1-5, dan ulasan wajib diisi.', null, 400);
}

// Pastikan detail pembelian milik pelanggan dan pesanan sudah selesai.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT dt.id_detail
     FROM detail_transaksi dt
     INNER JOIN transaksi t
        ON dt.id_transaksi = t.id_transaksi
     INNER JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan
     WHERE dt.id_detail = ?
       AND pl.id_user = ?
       AND t.jenis_transaksi = 'online'
       AND t.status_transaksi = 'selesai'
     LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'ii', $id_detail, $user['id_user']);
mysqli_stmt_execute($stmt);

$detail = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$detail) {
    kirim_json(false, 'Produk tidak ditemukan atau pesanan belum selesai.', null, 404);
}

// Simpan rating.
$stmt = mysqli_prepare(
    $koneksi,
    "INSERT INTO ulasan_produk
     (id_detail, rating, ulasan)
     VALUES (?, ?, ?)"
);

mysqli_stmt_bind_param($stmt, 'iis', $id_detail, $rating, $ulasan);

$berhasil = mysqli_stmt_execute($stmt);

if (!$berhasil) {
    $kode_error = mysqli_stmt_errno($stmt);
    mysqli_stmt_close($stmt);

    if ($kode_error === 1062) {
        kirim_json(false, 'Produk pada transaksi ini sudah diberi rating.', null, 409);
    }

    kirim_json(false, 'Gagal menyimpan rating.', null, 500);
}

$id_ulasan = mysqli_insert_id($koneksi);
mysqli_stmt_close($stmt);

kirim_json(true, 'Rating dan ulasan berhasil disimpan.', [
    'id_ulasan' => $id_ulasan,
    'id_detail' => $id_detail,
    'rating' => $rating
], 201);
