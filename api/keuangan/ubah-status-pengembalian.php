<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['Keuangan']);
$input = ambil_input_json();

$id_pengembalian = filter_var(
    $input['id_pengembalian'] ?? null,
    FILTER_VALIDATE_INT
);
$status_baru = trim(ambil_teks($input, 'status'));

if (
    $id_pengembalian === false ||
    $id_pengembalian <= 0 ||
    !in_array($status_baru, ['selesai', 'dibatalkan'], true)
) {
    kirim_json(false, 'Data status pengembalian tidak valid.', null, 422);
}

mysqli_begin_transaction($koneksi);

try {
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT status
         FROM pengembalian_dana
         WHERE id_pengembalian = ?
         FOR UPDATE"
    );
    mysqli_stmt_bind_param($stmt, 'i', $id_pengembalian);
    mysqli_stmt_execute($stmt);
    $refund = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$refund) {
        mysqli_rollback($koneksi);
        kirim_json(false, 'Data pengembalian dana tidak ditemukan.', null, 404);
    }

    if ($refund['status'] !== 'diproses') {
        mysqli_rollback($koneksi);
        kirim_json(
            false,
            'Hanya refund berstatus diproses yang dapat ditutup.',
            null,
            409
        );
    }

    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE pengembalian_dana
         SET status = ?
         WHERE id_pengembalian = ?
           AND status = 'diproses'"
    );
    mysqli_stmt_bind_param($stmt, 'si', $status_baru, $id_pengembalian);
    mysqli_stmt_execute($stmt);

    if (mysqli_stmt_affected_rows($stmt) !== 1) {
        mysqli_stmt_close($stmt);
        mysqli_rollback($koneksi);
        kirim_json(
            false,
            'Status refund berubah. Muat ulang daftar pengembalian.',
            null,
            409
        );
    }

    mysqli_stmt_close($stmt);
    mysqli_commit($koneksi);

    kirim_json(true, 'Status pengembalian dana berhasil diperbarui.', [
        'id_pengembalian' => $id_pengembalian,
        'status' => $status_baru
    ]);

} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log('[STATUS PENGEMBALIAN DANA] ' . $error->getMessage());
    kirim_json(false, 'Gagal memperbarui status pengembalian dana.', null, 500);
}
