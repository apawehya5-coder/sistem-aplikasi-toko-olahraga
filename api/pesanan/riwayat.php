<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['pelanggan']);

$id_user = (int) $user['id_user'];

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.status_transaksi,
        t.total,
        pb.status_verifikasi,
        pb.catatan_admin,
        pb.status_pembayaran,
        pb.konfirmasi_pelanggan,
        dt.id_detail,
        dt.id_produk,
        dt.jumlah,
        dt.harga_satuan,
        dt.subtotal,
        p.nama_produk,
        p.gambar,

        EXISTS (
            SELECT 1
            FROM aduan_pelanggan ap
            WHERE ap.id_transaksi = t.id_transaksi
              AND ap.status = 'menunggu'
        ) AS aduan_menunggu,

        EXISTS (
            SELECT 1
            FROM pengajuan_retur pr
            WHERE pr.id_detail = dt.id_detail
              AND pr.status IN ('menunggu', 'disetujui')
        ) AS retur_aktif

    FROM transaksi t
    INNER JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan
    LEFT JOIN pembayaran pb
        ON pb.id_pembayaran = (
            SELECT MAX(pb2.id_pembayaran)
            FROM pembayaran pb2
            WHERE pb2.id_transaksi = t.id_transaksi
        )
    LEFT JOIN detail_transaksi dt
        ON t.id_transaksi = dt.id_transaksi
    LEFT JOIN produk p
        ON dt.id_produk = p.id_produk
    WHERE pl.id_user = ?
    ORDER BY t.tanggal DESC, t.id_transaksi DESC"
);

mysqli_stmt_bind_param($stmt, 'i', $id_user);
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
            'status_verifikasi' => $row['status_verifikasi'],
            'catatan_admin' => $row['catatan_admin'],
            'status_pembayaran' => $row['status_pembayaran'],
            'konfirmasi_pelanggan' => $row['konfirmasi_pelanggan'] !== null
                ? (int) $row['konfirmasi_pelanggan']
                : null,
            'aduan_menunggu' => (bool) $row['aduan_menunggu'],
            'items' => []
        ];
    }

    if ($row['id_produk'] !== null) {
        $pesanan[$id]['items'][] = [
            'id_detail' => (int) $row['id_detail'],
            'id_produk' => (int) $row['id_produk'],
            'nama_produk' => $row['nama_produk'],
            'gambar' => $row['gambar'],
            'jumlah' => (int) $row['jumlah'],
            'harga_satuan' => (float) $row['harga_satuan'],
            'subtotal' => (float) $row['subtotal'],
            'retur_aktif' => (bool) $row['retur_aktif']
        ];
    }
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Riwayat pesanan berhasil diambil.', [
    'items' => array_values($pesanan)
]);
