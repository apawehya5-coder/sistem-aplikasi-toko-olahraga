<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/pembayaran.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin online']);

$input = ambil_input_json();

$id_pembayaran = (int) ($input['id_pembayaran'] ?? 0);
$keputusan = $input['keputusan'] ?? '';
$catatan = trim($input['catatan'] ?? '');

if (
    $id_pembayaran <= 0 ||
    !in_array($keputusan, ['disetujui', 'ditolak'], true)
) {
    kirim_json(false, 'Data verifikasi tidak valid.', null, 422);
}

if ($keputusan === 'ditolak' && $catatan === '') {
    kirim_json(false, 'Alasan penolakan wajib diisi.', null, 422);
}

$pesanValidasi = null;
$kodeValidasi = 400;

try {
    mysqli_begin_transaction($koneksi);

    // Ambil data pembayaran.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            pb.id_transaksi,
            pb.metode,
            pb.status_pembayaran,
            pb.status_verifikasi,
            pb.konfirmasi_pelanggan,
            pb.bukti_pembayaran,
            t.jenis_transaksi
         FROM pembayaran pb
         INNER JOIN transaksi t ON t.id_transaksi = pb.id_transaksi
         WHERE pb.id_pembayaran = ?
         FOR UPDATE"
    );

    if (!$stmt) {
        throw new Exception(mysqli_error($koneksi));
    }

    mysqli_stmt_bind_param($stmt, 'i', $id_pembayaran);

    if (!mysqli_stmt_execute($stmt)) {
        throw new Exception(mysqli_stmt_error($stmt));
    }

    $pembayaran = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$pembayaran) {
        $pesanValidasi = 'Data pembayaran tidak ditemukan.';
        $kodeValidasi = 404;
        throw new Exception('Data pembayaran tidak ditemukan.');
    }

    if (
        $pembayaran['jenis_transaksi'] !== 'online' ||
        $pembayaran['status_pembayaran'] !== 'pending' ||
        $pembayaran['status_verifikasi'] !== 'menunggu' ||
        (int) $pembayaran['konfirmasi_pelanggan'] !== 1
    ) {
        $pesanValidasi = 'Pembayaran sudah diproses atau belum diajukan pelanggan.';
        $kodeValidasi = 409;
        throw new Exception('Pembayaran sudah diproses atau belum diajukan pelanggan.');
    }

    if ($keputusan === 'disetujui') {
        $pathBukti = path_bukti_pembayaran_aman(
            $pembayaran['bukti_pembayaran']
        );

        if (!$pathBukti) {
            $pesanValidasi = 'Pembayaran tidak dapat disetujui karena bukti belum tersedia.';
            $kodeValidasi = 422;
            throw new Exception('Pembayaran tidak dapat disetujui karena bukti belum tersedia.');
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mimeBukti = $finfo->file($pathBukti);

        if (!in_array(
            $mimeBukti,
            ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
            true
        )) {
            $pesanValidasi = 'Jenis file bukti pembayaran tidak dapat diverifikasi.';
            $kodeValidasi = 422;
            throw new Exception('Jenis file bukti pembayaran tidak dapat diverifikasi.');
        }
    }

    $id_transaksi = (int) $pembayaran['id_transaksi'];

    // Cari akun pelanggan pemilik transaksi.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT pl.id_user, t.jenis_transaksi
         FROM transaksi t
         LEFT JOIN pelanggan pl
            ON pl.id_pelanggan = t.id_pelanggan
         WHERE t.id_transaksi = ?
         LIMIT 1
         FOR UPDATE"
    );

    if (!$stmt) {
        throw new Exception(mysqli_error($koneksi));
    }

    mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);

    if (!mysqli_stmt_execute($stmt)) {
        throw new Exception(mysqli_stmt_error($stmt));
    }

    $data_pelanggan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $id_user_pelanggan = (int) ($data_pelanggan['id_user'] ?? 0);

    if (
        !$data_pelanggan ||
        $data_pelanggan['jenis_transaksi'] !== 'online'
    ) {
        $pesanValidasi = 'Admin Online hanya dapat memverifikasi pembayaran pesanan online.';
        $kodeValidasi = 403;
        throw new Exception('Admin Online hanya dapat memverifikasi pembayaran pesanan online.');
    }

    if ($keputusan === 'disetujui') {

        // Perbarui pembayaran.
        $stmt = mysqli_prepare(
            $koneksi,
            "UPDATE pembayaran
             SET status_pembayaran = 'lunas',
                 status_verifikasi = 'disetujui',
                 tanggal_bayar = CURDATE(),
                 catatan_admin = ?
             WHERE id_pembayaran = ?"
        );

        if (!$stmt) {
            throw new Exception(mysqli_error($koneksi));
        }

        mysqli_stmt_bind_param($stmt, 'si', $catatan, $id_pembayaran);

        if (!mysqli_stmt_execute($stmt)) {
            throw new Exception(mysqli_stmt_error($stmt));
        }

        mysqli_stmt_close($stmt);

        // Perbarui status transaksi.
        $stmt = mysqli_prepare(
            $koneksi,
            "UPDATE transaksi
             SET status_transaksi = 'transaksi berhasil'
             WHERE id_transaksi = ?"
        );

        if (!$stmt) {
            throw new Exception(mysqli_error($koneksi));
        }

        mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);

        if (!mysqli_stmt_execute($stmt)) {
            throw new Exception(mysqli_stmt_error($stmt));
        }

        mysqli_stmt_close($stmt);

        $judul_notifikasi = 'Pembayaran berhasil diverifikasi';
        $pesan_notifikasi = 'Pembayaran pesanan kamu telah disetujui. Pesanan akan segera diproses.';

    } else {

        // Tolak pembayaran.
        $stmt = mysqli_prepare(
            $koneksi,
            "UPDATE pembayaran
             SET status_verifikasi = 'ditolak',
                 konfirmasi_pelanggan = 0,
                 tanggal_konfirmasi = NULL,
                 catatan_admin = ?
             WHERE id_pembayaran = ?"
        );

        if (!$stmt) {
            throw new Exception(mysqli_error($koneksi));
        }

        mysqli_stmt_bind_param($stmt, 'si', $catatan, $id_pembayaran);

        if (!mysqli_stmt_execute($stmt)) {
            throw new Exception(mysqli_stmt_error($stmt));
        }

        mysqli_stmt_close($stmt);

        $judul_notifikasi = 'Pembayaran ditolak';
        $pesan_notifikasi = 'Pembayaran pesanan kamu ditolak. Silakan periksa catatan admin dan ajukan ulang pembayaran.';
    }

    // Buat notifikasi jika transaksi terhubung dengan akun pelanggan.
    if ($id_user_pelanggan > 0) {
        $stmt = mysqli_prepare(
            $koneksi,
            "INSERT INTO notifikasi
                (id_user, id_transaksi, judul, pesan, tipe)
             VALUES (?, ?, ?, ?, 'pembayaran')"
        );

        if (!$stmt) {
            throw new Exception(mysqli_error($koneksi));
        }

        mysqli_stmt_bind_param(
            $stmt,
            'iiss',
            $id_user_pelanggan,
            $id_transaksi,
            $judul_notifikasi,
            $pesan_notifikasi
        );

        if (!mysqli_stmt_execute($stmt)) {
            throw new Exception(mysqli_stmt_error($stmt));
        }

        mysqli_stmt_close($stmt);
    }

    mysqli_commit($koneksi);

    kirim_json(
        true,
        $keputusan === 'disetujui'
            ? 'Pembayaran berhasil disetujui.'
            : 'Pembayaran ditolak. Pelanggan dapat mengajukan ulang.',
        [
            'id_pembayaran' => $id_pembayaran,
            'id_transaksi' => $id_transaksi,
            'keputusan' => $keputusan,
            'notifikasi_dibuat' => $id_user_pelanggan > 0
        ]
    );

} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log($error->getMessage());

    kirim_json(
        false,
        $pesanValidasi ?? 'Verifikasi pembayaran gagal diproses.',
        null,
        $kodeValidasi
    );
}
