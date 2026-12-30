<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin online']);
$data = ambil_input_json();
$idPromo = filter_var($data['id_promo'] ?? null, FILTER_VALIDATE_INT);

if (!$idPromo || $idPromo <= 0) {
    kirim_json(false, 'ID promo tidak valid.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    "DELETE FROM promo WHERE id_promo = ?"
);
if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan penghapusan promo.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $idPromo);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Promo gagal dihapus.', null, 500);
}

$terhapus = mysqli_stmt_affected_rows($stmt) > 0;
mysqli_stmt_close($stmt);

if (!$terhapus) {
    kirim_json(false, 'Promo tidak ditemukan.', null, 404);
}

kirim_json(true, 'Promo berhasil dihapus.');
