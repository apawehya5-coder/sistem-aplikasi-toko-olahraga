<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/promo.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['admin online']);
$data = ambil_input_json();
$promo = validasi_data_promo($koneksi, $data);
$idUser = (int) ($user['id_user'] ?? 0);

if ($idUser <= 0) {
    kirim_json(false, 'Data pengguna tidak valid.', null, 401);
}

mysqli_begin_transaction($koneksi);

try {
    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO promo
            (nama_promo, deskripsi_promo, target_tipe, target_id, diskon,
             berlaku_untuk, tanggal_mulai, tanggal_selesai, id_user)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    if (!$stmt) {
        throw new RuntimeException('Gagal menyiapkan penyimpanan promo.');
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
        $idUser
    );

    if (!mysqli_stmt_execute($stmt)) {
        mysqli_stmt_close($stmt);
        throw new RuntimeException('Promo gagal disimpan.');
    }

    $idPromo = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    simpan_target_produk_promo(
        $koneksi,
        $idPromo,
        $promo['target_tipe'],
        $promo['target_ids']
    );

    mysqli_commit($koneksi);
    kirim_json(true, 'Promo berhasil disimpan.', [
        'id_promo' => $idPromo
    ], 201);
} catch (Throwable $error) {
    mysqli_rollback($koneksi);
    error_log('[PROMO TAMBAH] ' . $error->getMessage());
    kirim_json(false, 'Promo gagal disimpan.', null, 500);
}
