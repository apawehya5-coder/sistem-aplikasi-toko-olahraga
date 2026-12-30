<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$id_transaksi = isset($_GET['id_transaksi'])
    ? (int) $_GET['id_transaksi']
    : 0;

if ($id_transaksi <= 0) {
    kirim_json(false, 'ID transaksi tidak valid.', null, 400);
}

// 1. Ambil transaksi milik pelanggan yang sedang login.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.status_transaksi,
        t.total,
        t.nama_penerima,
        t.telepon_penerima,
        t.alamat_pengiriman,
        t.kota_pengiriman,
        t.provinsi_pengiriman,
        t.kode_pos_pengiriman,
        t.no_resi
    FROM transaksi t
    INNER JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan
    WHERE t.id_transaksi = ?
      AND pl.id_user = ?
    LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'ii', $id_transaksi, $id_user);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$pesanan = mysqli_fetch_assoc($result);

mysqli_stmt_close($stmt);

if (!$pesanan) {
    kirim_json(false, 'Pesanan tidak ditemukan.', null, 404);
}

// 2. Ambil detail produk dalam transaksi.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        dt.id_detail,
        dt.id_produk,
        dt.id_varian,
        dt.varian_snapshot,
        p.nama_produk,
        p.gambar,
        dt.jumlah,
        dt.harga_satuan,
        dt.subtotal
    FROM detail_transaksi dt
    INNER JOIN produk p
        ON dt.id_produk = p.id_produk
    WHERE dt.id_transaksi = ?
    ORDER BY dt.id_detail ASC"
);

mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_detail'] = (int) $row['id_detail'];
    $row['id_produk'] = (int) $row['id_produk'];
    $row['id_varian'] = $row['id_varian'] !== null
        ? (int) $row['id_varian']
        : null;
    $row['jumlah'] = (int) $row['jumlah'];
    $row['harga_satuan'] = (float) $row['harga_satuan'];
    $row['subtotal'] = (float) $row['subtotal'];

    $items[] = $row;
}

mysqli_stmt_close($stmt);

// 3. Ambil pembayaran terbaru.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        id_pembayaran,
        metode,
        penyedia_pembayaran,
        jumlah_bayar,
        tanggal_bayar,
        status_pembayaran,
        bukti_pembayaran,
        konfirmasi_pelanggan,
        tanggal_konfirmasi,
        status_verifikasi,
        catatan_admin
    FROM pembayaran
    WHERE id_transaksi = ?
    ORDER BY id_pembayaran DESC
    LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$pembayaran = mysqli_fetch_assoc($result);

mysqli_stmt_close($stmt);

if ($pembayaran) {
    $pembayaran['id_pembayaran'] = (int) $pembayaran['id_pembayaran'];
    $pembayaran['jumlah_bayar'] = (float) $pembayaran['jumlah_bayar'];
    $pembayaran['konfirmasi_pelanggan'] =
        (int) $pembayaran['konfirmasi_pelanggan'];
}

// 4. Format data transaksi.
$pesanan['id_transaksi'] = (int) $pesanan['id_transaksi'];
$pesanan['total'] = (float) $pesanan['total'];

// 5. Kirim respons JSON.
kirim_json(true, 'Detail pesanan berhasil diambil.', [
    'pesanan' => $pesanan,
    'items' => $items,
    'pembayaran' => $pembayaran
]);
