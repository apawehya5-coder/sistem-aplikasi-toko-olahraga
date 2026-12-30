<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/promo.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin online']);
$data = ambil_input_json();
$idPromo = filter_var($data['id_promo'] ?? null, FILTER_VALIDATE_INT);

if (!$idPromo || $idPromo <= 0) {
    kirim_json(false, 'ID promo tidak valid.', null, 422);
}

$promo = validasi_data_promo($koneksi, $data);
mysqli_begin_transaction($koneksi);

try {
    $cek = mysqli_prepare(
        $koneksi,
        "SELECT id_promo FROM promo WHERE id_promo = ? FOR UPDATE"
    );
    if (!$cek) {
        throw new RuntimeException('Gagal memeriksa promo.');
    }

    mysqli_stmt_bind_param($cek, 'i', $idPromo);
    mysqli_stmt_execute($cek);
    $ada = mysqli_fetch_assoc(mysqli_stmt_get_result($cek));
    mysqli_stmt_close($cek);

    if (!$ada) {
        mysqli_rollback($koneksi);
        kirim_json(false, 'Promo tidak ditemukan.', null, 404);
    }

    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE promo
         SET nama_promo = ?, deskripsi_promo = ?, target_tipe = ?, target_id = ?,
             diskon = ?, berlaku_untuk = ?, tanggal_mulai = ?, tanggal_selesai = ?
         WHERE id_promo = ?"
    );
    if (!$stmt) {
        throw new RuntimeException('Gagal menyiapkan perubahan promo.');
    }

    mysqli_stmt_bind_param(
        $stmt,
        'sssidsssi',
        $promo['nama_promo'],
        $promo['deskripsi_promo'],
        $promo['target_tipe'],
        $promo['target_id'],
        $promo['diskon'],
        $promo['berlaku_untuk'],
        $promo['tanggal_mulai'],
        $promo['tanggal_selesai'],
        $idPromo
    );

    if (!mysqli_stmt_execute($stmt)) {
        mysqli_stmt_close($stmt);
        throw new RuntimeException('Perubahan promo gagal disimpan.');
    }
    mysqli_stmt_close($stmt);

    simpan_target_produk_promo(
        $koneksi,
        $idPromo,
        $promo['target_tipe'],
        $promo['target_ids']
    );

    mysqli_commit($koneksi);
    kirim_json(true, 'Promo berhasil diperbarui.');
} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log('[PROMO UBAH] ' . $error->getMessage());
    kirim_json(false, 'Perubahan promo gagal disimpan.', null, 500);
}
