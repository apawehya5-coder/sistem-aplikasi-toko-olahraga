<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin online']);

$data = ambil_input_json();

$idPromo = filter_var(
    $data['id_promo'] ?? null,
    FILTER_VALIDATE_INT
);

if (!$idPromo || $idPromo <= 0) {
    kirim_json(false, 'ID promo tidak valid.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_promo, status FROM promo WHERE id_promo = ?"
);

mysqli_stmt_bind_param($stmt, 'i', $idPromo);
mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);
$promo = mysqli_fetch_assoc($hasil);

mysqli_stmt_close($stmt);

if (!$promo) {
    kirim_json(false, 'Promo tidak ditemukan.', null, 404);
}

if ($promo['status'] === 'nonaktif') {
    kirim_json(false, 'Promo sudah nonaktif.', null, 409);
}

$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE promo SET status = 'nonaktif' WHERE id_promo = ?"
);

mysqli_stmt_bind_param($stmt, 'i', $idPromo);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal menonaktifkan promo.', null, 500);
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Promo berhasil dinonaktifkan.');
