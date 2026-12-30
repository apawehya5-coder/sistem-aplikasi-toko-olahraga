<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$sql = "SELECT
            w.id_wishlist,
            p.id_produk,
            p.nama_produk,
            p.harga_jual,
            p.promo,
            p.gambar,
            p.stok,
            p.deskripsi,
            k.nama_kategori,
            CASE
                WHEN p.promo > 0 THEN p.promo
                ELSE p.harga_jual
            END AS harga_akhir
        FROM wishlist w
        INNER JOIN produk p ON w.id_produk = p.id_produk
        LEFT JOIN kategori k ON p.id_kategori = k.id_kategori
        WHERE w.id_user = ?
        ORDER BY w.created_at DESC";

$stmt = mysqli_prepare($koneksi, $sql);
mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Data wishlist berhasil diambil.', [
    'items' => $items,
    'total_item' => count($items)
]);
