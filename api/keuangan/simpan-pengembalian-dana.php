<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['Keuangan']);
$input = ambil_input_json();

$kode_transaksi = trim(ambil_teks($input, 'kode_transaksi'));
$tanggal = trim(ambil_teks($input, 'tanggal'));
$keterangan = trim(ambil_teks($input, 'keterangan'));
$jumlahInput = $input['jumlah'] ?? null;
$panjangKeterangan = preg_match_all('/./us', $keterangan);

if (
    $kode_transaksi === '' ||
    strlen($kode_transaksi) > 30 ||
    $tanggal === '' ||
    $panjangKeterangan === false ||
    $panjangKeterangan > 200 ||
    !(is_string($jumlahInput) || is_int($jumlahInput) || is_float($jumlahInput))
) {
    kirim_json(false, 'Data pengembalian dana tidak lengkap atau tidak valid.', null, 422);
}

$tanggalObj = DateTime::createFromFormat('!Y-m-d', $tanggal);

if (!$tanggalObj || $tanggalObj->format('Y-m-d') !== $tanggal) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 422);
}

$jumlah = (string) $jumlahInput;
$status = 'diproses';

if (
    !preg_match('/^(?:0|[1-9][0-9]{0,12})(?:\.[0-9]{1,2})?$/D', $jumlah) ||
    (float) $jumlah <= 0
) {
    kirim_json(false, 'Nominal pengembalian harus lebih dari nol dan maksimal dua desimal.', null, 422);
}

mysqli_begin_transaction($koneksi);

try {
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            t.id_transaksi,
            p.id_pembayaran,
            p.jumlah_bayar,
            p.status_pembayaran,
            p.status_verifikasi
         FROM transaksi t
         INNER JOIN pembayaran p
            ON t.id_transaksi = p.id_transaksi
         WHERE t.kode_transaksi = ?
         ORDER BY p.id_pembayaran DESC
         LIMIT 1
         FOR UPDATE"
    );
    mysqli_stmt_bind_param($stmt, 's', $kode_transaksi);
    mysqli_stmt_execute($stmt);
    $pembayaran = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$pembayaran) {
        mysqli_rollback($koneksi);
        kirim_json(false, 'Transaksi atau pembayaran tidak ditemukan.', null, 404);
    }

    if (
        $pembayaran['status_pembayaran'] !== 'lunas' ||
        $pembayaran['status_verifikasi'] !== 'disetujui'
    ) {
        mysqli_rollback($koneksi);
        kirim_json(
            false,
            'Refund hanya dapat dicatat untuk pembayaran lunas dan disetujui.',
            null,
            422
        );
    }

    $id_transaksi = (int) $pembayaran['id_transaksi'];
    $id_pembayaran = (int) $pembayaran['id_pembayaran'];

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT COALESCE(SUM(jumlah), 0) AS jumlah_terpakai
         FROM pengembalian_dana
         WHERE id_pembayaran = ?
           AND status IN ('diproses', 'selesai')"
    );
    mysqli_stmt_bind_param($stmt, 'i', $id_pembayaran);
    mysqli_stmt_execute($stmt);
    $refundSebelumnya = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $jumlahTerpakai = $refundSebelumnya['jumlah_terpakai'];
    $jumlahDibayar = $pembayaran['jumlah_bayar'];
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            (CAST(? AS DECIMAL(15,2)) <= CAST(? AS DECIMAL(15,2))) AS nominal_valid,
            (
                CAST(? AS DECIMAL(15,2)) + CAST(? AS DECIMAL(15,2))
                <= CAST(? AS DECIMAL(15,2))
            ) AS jumlah_valid"
    );
    mysqli_stmt_bind_param(
        $stmt,
        'sssss',
        $jumlah,
        $jumlahDibayar,
        $jumlahTerpakai,
        $jumlah,
        $jumlahDibayar
    );
    mysqli_stmt_execute($stmt);
    $validasiNominal = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (
        (int) $validasiNominal['nominal_valid'] !== 1 ||
        (
            $status !== 'dibatalkan' &&
            (int) $validasiNominal['jumlah_valid'] !== 1
        )
    ) {
        mysqli_rollback($koneksi);
        kirim_json(
            false,
            'Jumlah refund melebihi pembayaran yang diterima setelah memperhitungkan refund lain.',
            null,
            422
        );
    }

    $id_user = (int) $user['id_user'];
    $keteranganSimpan = $keterangan === '' ? null : $keterangan;
    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO pengembalian_dana
            (id_transaksi, id_pembayaran, id_user, jumlah,
             tanggal, status, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    mysqli_stmt_bind_param(
        $stmt,
        'iiissss',
        $id_transaksi,
        $id_pembayaran,
        $id_user,
        $jumlah,
        $tanggal,
        $status,
        $keteranganSimpan
    );
    mysqli_stmt_execute($stmt);
    $id_pengembalian = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Pengembalian dana berhasil dicatat.', [
        'id_pengembalian' => $id_pengembalian,
        'id_transaksi' => $id_transaksi,
        'id_pembayaran' => $id_pembayaran,
        'jumlah' => $jumlah,
        'status' => $status
    ]);

} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log('[PENGEMBALIAN DANA] ' . $error->getMessage());
    kirim_json(false, 'Gagal menyimpan pengembalian dana.', null, 500);
}
