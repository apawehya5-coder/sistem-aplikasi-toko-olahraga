<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin online']);

/*
 * PESANAN MASUK ADMIN ONLINE
 * Hanya mengambil pesanan online yang sudah dibayar
 * dan disetujui oleh admin.
 *
 * Mengambil pembayaran terbaru untuk setiap transaksi
 * agar tidak menghasilkan baris pesanan ganda.
 */

$sql = "
    SELECT
        t.id_transaksi,
        t.kode_transaksi,
        t.tanggal,
        t.total,
        t.status_transaksi,
        t.no_resi,
        t.nama_penerima,
        t.telepon_penerima,
        t.alamat_pengiriman,
        t.kota_pengiriman,
        t.provinsi_pengiriman,
        t.kode_pos_pengiriman,
        pl.nama_pelanggan,
        u.email,
        pb.metode,
        pb.status_pembayaran,
        pb.status_verifikasi,
        pb.bukti_pembayaran

    FROM transaksi t

    INNER JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan

    LEFT JOIN users u
        ON pl.id_user = u.id_user

    INNER JOIN (
        SELECT
            p.id_transaksi,
            p.metode,
            p.status_pembayaran,
            p.status_verifikasi,
            p.bukti_pembayaran

        FROM pembayaran p

        INNER JOIN (
            SELECT
                id_transaksi,
                MAX(id_pembayaran) AS id_pembayaran
            FROM pembayaran
            GROUP BY id_transaksi
        ) terbaru
            ON p.id_pembayaran = terbaru.id_pembayaran

        WHERE p.status_pembayaran = 'lunas'
          AND p.status_verifikasi = 'disetujui'

    ) pb
        ON t.id_transaksi = pb.id_transaksi

    WHERE t.jenis_transaksi = 'online'
      AND t.status_transaksi IN (
          'transaksi berhasil',
          'diproses',
          'dikirim',
          'selesai'
      )

    ORDER BY t.tanggal DESC, t.id_transaksi DESC
";

$result = mysqli_query($koneksi, $sql);

if (!$result) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Gagal mengambil daftar pesanan.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $items[] = $row;
}

kirim_json(true, 'Daftar pesanan berhasil dimuat.', [
    'items' => $items
]);
