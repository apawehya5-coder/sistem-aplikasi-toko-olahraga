<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/pembayaran.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin online']);

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        pb.id_pembayaran,
        pb.id_transaksi,
        pb.metode,
        pb.penyedia_pembayaran,
        pb.jumlah_bayar,
        pb.bukti_pembayaran,
        pb.tanggal_konfirmasi,
        pb.status_verifikasi,
        pb.status_pembayaran,
        t.kode_transaksi,
        t.tanggal,
        pl.nama_pelanggan
     FROM pembayaran pb
     INNER JOIN transaksi t
        ON pb.id_transaksi = t.id_transaksi
     INNER JOIN pelanggan pl
        ON t.id_pelanggan = pl.id_pelanggan
     WHERE pb.konfirmasi_pelanggan = 1
       AND pb.status_verifikasi = 'menunggu'
       AND pb.status_pembayaran = 'pending'
       AND t.jenis_transaksi = 'online'
     ORDER BY pb.tanggal_konfirmasi ASC"
);

if (!$stmt) {
    error_log(mysqli_error($koneksi));
    kirim_json(false, 'Gagal menyiapkan daftar pembayaran.', null, 500);
}

mysqli_stmt_execute($stmt);
$result = mysqli_stmt_get_result($stmt);

$items = [];

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_pembayaran'] = (int) $row['id_pembayaran'];
    $row['id_transaksi'] = (int) $row['id_transaksi'];
    $row['jumlah_bayar'] = (float) $row['jumlah_bayar'];
    $pathBukti = path_bukti_pembayaran_aman($row['bukti_pembayaran']);
    $row['ada_bukti'] = false;

    if ($pathBukti) {
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mimeBukti = $finfo->file($pathBukti);
        $row['ada_bukti'] = in_array(
            $mimeBukti,
            ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
            true
        );
    }

    $row['url_bukti'] = $row['ada_bukti']
        ? 'bukti.php?id_pembayaran=' . $row['id_pembayaran']
        : null;
    unset($row['bukti_pembayaran']);
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Daftar pembayaran berhasil diambil.', [
    'items' => $items
]);
