<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['Keuangan']);

$sql = "
    SELECT
        p.id_pengeluaran,
        p.id_user,
        p.tanggal,
        p.kategori_pengeluaran,
        p.keterangan,
        p.jumlah,
        u.nama AS nama_petugas
    FROM pengeluaran p
    LEFT JOIN users u
        ON p.id_user = u.id_user
    ORDER BY p.tanggal DESC, p.id_pengeluaran DESC
";

$hasil = mysqli_query($koneksi, $sql);

if (!$hasil) {
    kirim_json(false, 'Gagal mengambil data pengeluaran.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $items[] = $row;
}

kirim_json(true, 'Daftar pengeluaran berhasil dimuat.', [
    'items' => $items,
    'total' => count($items)
]);
