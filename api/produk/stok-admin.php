<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin online']);

$cari = trim($_GET['cari'] ?? '');

$sql = "
    SELECT
        p.id_produk,
        p.nama_produk,
        k.nama_kategori,
        p.harga_jual,
        p.stok,
        CASE
            WHEN p.stok <= 0 THEN 'Habis'
            WHEN p.stok <= 5 THEN 'Menipis'
            ELSE 'Tersedia'
        END AS status_stok
    FROM produk p
    LEFT JOIN kategori k
        ON p.id_kategori = k.id_kategori
";

if ($cari !== '') {
    $sql .= " WHERE p.nama_produk LIKE ?";
}

$sql .= " ORDER BY p.nama_produk ASC";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan query stok.', null, 500);
}

if ($cari !== '') {
    $keyword = '%' . $cari . '%';
    mysqli_stmt_bind_param($stmt, 's', $keyword);
}

mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Data stok berhasil diambil.', [
    'items' => $items,
    'total_produk' => count($items)
]);
