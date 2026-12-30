<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin online']);
$data = ambil_input_json();
$idPromo = filter_var($data['id_promo'] ?? null, FILTER_VALIDATE_INT);
$status = $data['status'] ?? null;

if (!$idPromo || $idPromo <= 0) {
    kirim_json(false, 'ID promo tidak valid.', null, 422);
}

if (!in_array($status, ['aktif', 'nonaktif'], true)) {
    kirim_json(false, 'Status promo tidak valid.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE promo SET status = ? WHERE id_promo = ?"
);
if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan perubahan status promo.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'si', $status, $idPromo);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Status promo gagal diperbarui.', null, 500);
}

$berubah = mysqli_stmt_affected_rows($stmt);
mysqli_stmt_close($stmt);

if ($berubah === 0) {
    $cek = mysqli_prepare(
        $koneksi,
        "SELECT id_promo FROM promo WHERE id_promo = ?"
    );
    if (!$cek) {
        kirim_json(false, 'Gagal memeriksa promo.', null, 500);
    }

    mysqli_stmt_bind_param($cek, 'i', $idPromo);
    mysqli_stmt_execute($cek);
    $ada = mysqli_fetch_assoc(mysqli_stmt_get_result($cek));
    mysqli_stmt_close($cek);

    if (!$ada) {
        kirim_json(false, 'Promo tidak ditemukan.', null, 404);
    }
}

kirim_json(
    true,
    $status === 'aktif'
        ? 'Promo berhasil diaktifkan.'
        : 'Promo berhasil dinonaktifkan.'
);
