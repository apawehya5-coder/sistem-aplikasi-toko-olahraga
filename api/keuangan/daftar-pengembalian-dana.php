<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['Keuangan']);

$sql = "
    SELECT
        r.id_pengembalian,
        r.id_transaksi,
        r.id_pembayaran,
        r.id_user,
        r.jumlah,
        r.tanggal,
        r.status,
        r.keterangan,
        t.kode_transaksi,
        t.jenis_transaksi,
        u.nama AS nama_petugas
    FROM pengembalian_dana r
    INNER JOIN transaksi t
        ON r.id_transaksi = t.id_transaksi
    LEFT JOIN users u
        ON r.id_user = u.id_user
    ORDER BY r.tanggal DESC, r.id_pengembalian DESC
";

$hasil = mysqli_query($koneksi, $sql);
$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $row['id_pengembalian'] = (int) $row['id_pengembalian'];
    $items[] = $row;
}

$hasilTotal = mysqli_query(
    $koneksi,
    "SELECT CAST(COALESCE(SUM(jumlah), 0) AS CHAR) AS total_selesai
     FROM pengembalian_dana
     WHERE status = 'selesai'"
);
$totalSelesai = mysqli_fetch_assoc($hasilTotal);

kirim_json(true, 'Daftar pengembalian dana berhasil dimuat.', [
    'items' => $items,
    'total' => count($items),
    'summary' => [
        'total_selesai' => $totalSelesai['total_selesai']
    ]
]);
