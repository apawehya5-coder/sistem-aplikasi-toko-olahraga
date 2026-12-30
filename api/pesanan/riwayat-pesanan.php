<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

// Ambil ID pelanggan berdasarkan akun yang sedang login.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_pelanggan
     FROM pelanggan
     WHERE id_user = ?
     LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$pelanggan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$pelanggan) {
    kirim_json(true, 'Belum ada riwayat pesanan.', [
        'items' => []
    ]);
}

$id_pelanggan = (int) $pelanggan['id_pelanggan'];

// Ambil transaksi dan seluruh produk di dalamnya.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.status_transaksi,
        t.total,
        dt.id_detail,
        dt.id_produk,
        dt.jumlah,
        dt.harga_satuan,
        dt.subtotal,
        p.nama_produk,
        p.gambar
     FROM transaksi t
     INNER JOIN detail_transaksi dt
        ON t.id_transaksi = dt.id_transaksi
     LEFT JOIN produk p
        ON dt.id_produk = p.id_produk
     WHERE t.id_pelanggan = ?
     ORDER BY t.id_transaksi DESC, dt.id_detail ASC"
);

mysqli_stmt_bind_param($stmt, 'i', $id_pelanggan);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$pesanan = [];

while ($row = mysqli_fetch_assoc($result)) {
    $id = (int) $row['id_transaksi'];

    if (!isset($pesanan[$id])) {
        $pesanan[$id] = [
            'id_transaksi' => $id,
            'kode_transaksi' => $row['kode_transaksi'],
            'tanggal' => $row['tanggal'],
            'status_transaksi' => $row['status_transaksi'],
            'total' => (float) $row['total'],
            'items' => []
        ];
    }

        $pesanan[$id]['items'][] = [
        'id_detail' => (int) $row['id_detail'],
        'id_produk' => (int) $row['id_produk'],
        'nama_produk' => $row['nama_produk'] ?? 'Produk tidak tersedia',
        'gambar' => $row['gambar'],
        'jumlah' => (int) $row['jumlah'],
        'harga_satuan' => (float) $row['harga_satuan'],
        'subtotal' => (float) $row['subtotal']
    ];
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Riwayat pesanan berhasil diambil.', [
    'items' => array_values($pesanan)
]);
