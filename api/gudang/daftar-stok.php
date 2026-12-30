<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['staff Gudang', 'admin']);

$sql = "
    SELECT
        p.id_produk,
        p.nama_produk,
        p.stok,
        k.nama_kategori
    FROM produk p
    LEFT JOIN kategori k ON p.id_kategori = k.id_kategori
    ORDER BY p.nama_produk ASC
";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    kirim_json(false, 'Gagal mengambil data stok.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $items[] = [
        'id_produk' => (int) $row['id_produk'],
        'nama_produk' => $row['nama_produk'],
        'kategori' => $row['nama_kategori'] ?? '-',
        'stok' => (int) $row['stok']
    ];
}

kirim_json(true, 'Data stok berhasil dimuat.', [
    'items' => $items
]); 