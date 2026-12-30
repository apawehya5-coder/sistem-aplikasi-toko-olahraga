<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['admin online']);

$input = ambil_input_json();

$id_aduan = (int) ($input['id_aduan'] ?? 0);
$tanggapan = trim($input['tanggapan'] ?? '');

if ($id_aduan <= 0 || $tanggapan === '') {
    kirim_json(false, 'ID aduan dan tanggapan wajib diisi.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE aduan_pelanggan
     SET tanggapan_admin = ?,
         status = 'dibalas',
         tanggal_tanggapan = NOW()
     WHERE id_aduan = ?
       AND status = 'menunggu'"
);

mysqli_stmt_bind_param($stmt, 'si', $tanggapan, $id_aduan);
mysqli_stmt_execute($stmt);

$terubah = mysqli_stmt_affected_rows($stmt);
mysqli_stmt_close($stmt);

if ($terubah === 0) {
    kirim_json(
        false,
        'Aduan tidak ditemukan atau sudah ditanggapi.',
        null,
        404
    );
}

kirim_json(true, 'Tanggapan berhasil dikirim.', [
    'id_aduan' => $id_aduan,
    'status' => 'dibalas'
]);
