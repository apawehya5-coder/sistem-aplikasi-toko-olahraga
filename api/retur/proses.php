<?php
/**
 * POST: Admin Online menyetujui atau menolak pengajuan retur.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['admin online']);
$input = ambil_input_json();

$id_retur = (int) ($input['id_retur'] ?? 0);
$keputusan = $input['keputusan'] ?? '';
$catatan = trim(ambil_teks($input, 'catatan_admin'));

if ($id_retur <= 0) {
    kirim_json(false, 'ID pengajuan retur tidak valid.', null, 400);
}

if (!in_array($keputusan, ['disetujui', 'ditolak'], true)) {
    kirim_json(false, 'Keputusan harus disetujui atau ditolak.', null, 400);
}

if ($catatan === '') {
    kirim_json(false, 'Catatan admin wajib diisi.', null, 400);
}

// Pastikan pengajuan retur tersedia dan masih menunggu.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_retur FROM pengajuan_retur
     WHERE id_retur = ? AND status = 'menunggu'"
);

mysqli_stmt_bind_param($stmt, 'i', $id_retur);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);
$retur = mysqli_fetch_assoc($result);

mysqli_stmt_close($stmt);

if (!$retur) {
    kirim_json(false, 'Pengajuan tidak ditemukan atau sudah diproses.', null, 404);
}

// Simpan keputusan admin.
$stmt = mysqli_prepare(
    $koneksi,
    "UPDATE pengajuan_retur
     SET status = ?, catatan_admin = ?, tanggal_diproses = NOW()
     WHERE id_retur = ? AND status = 'menunggu'"
);

mysqli_stmt_bind_param(
    $stmt,
    'ssi',
    $keputusan,
    $catatan,
    $id_retur
);

$berhasil = mysqli_stmt_execute($stmt);
$jumlah_diubah = mysqli_stmt_affected_rows($stmt);

mysqli_stmt_close($stmt);

if (!$berhasil || $jumlah_diubah !== 1) {
    kirim_json(false, 'Gagal memproses pengajuan retur.', null, 500);
}

kirim_json(true, 'Pengajuan retur berhasil ' . $keputusan . '.', [
    'id_retur' => $id_retur,
    'status' => $keputusan
]);
