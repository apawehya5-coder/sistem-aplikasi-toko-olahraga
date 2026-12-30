<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['staff Gudang', 'admin']);

$sql = "
    SELECT
        m.id_mutasi,
        m.tanggal,
        m.jenis_mutasi,
        m.jumlah,
        m.keterangan,
        p.nama_produk,
        u.nama AS nama_petugas
    FROM mutasi_stok m
    INNER JOIN produk p ON m.id_produk = p.id_produk
    LEFT JOIN users u ON m.id_user = u.id_user
    ORDER BY m.tanggal DESC, m.id_mutasi DESC
";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    kirim_json(false, 'Gagal mengambil riwayat mutasi.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $jumlah = (int) $row['jumlah'];

    if ($row['jenis_mutasi'] === 'keluar') {
        $jumlah = -$jumlah;
    }

    $items[] = [
        'id_mutasi' => (int) $row['id_mutasi'],
        'tanggal' => $row['tanggal'],
        'nama_produk' => $row['nama_produk'],
        'jenis_mutasi' => $row['jenis_mutasi'],
        'jumlah' => $jumlah,
        'petugas' => $row['nama_petugas'] ?? '-',
        'keterangan' => $row['keterangan'] ?? ''
    ];
}

kirim_json(true, 'Riwayat mutasi berhasil dimuat.', [
    'items' => $items
]);
