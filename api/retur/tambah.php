<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$id_detail = (int) ($_POST['id_detail'] ?? 0);
$alasan = trim($_POST['alasan'] ?? '');
$keterangan = trim($_POST['keterangan'] ?? '');

if ($id_detail <= 0 || $alasan === '') {
    kirim_json(false, 'Detail transaksi dan alasan retur wajib diisi.', null, 400);
}


// Pastikan detail transaksi milik pelanggan,
// transaksi online, dan statusnya sudah selesai.
$sql = "
    SELECT d.id_detail
    FROM detail_transaksi d
    JOIN transaksi t ON d.id_transaksi = t.id_transaksi
    JOIN pelanggan pl ON t.id_pelanggan = pl.id_pelanggan
    WHERE d.id_detail = ?
      AND pl.id_user = ?
      AND t.jenis_transaksi = 'online'
      AND t.status_transaksi = 'selesai'
    LIMIT 1
";

$stmt = mysqli_prepare($koneksi, $sql);
mysqli_stmt_bind_param($stmt, 'ii', $id_detail, $id_user);
mysqli_stmt_execute($stmt);
$result = mysqli_stmt_get_result($stmt);
$detail = mysqli_fetch_assoc($result);
mysqli_stmt_close($stmt);

if (!$detail) {
    kirim_json(false, 'Produk tidak ditemukan atau tidak memenuhi syarat retur.', null, 403);
}

// Cegah pengajuan retur aktif yang berulang.
$sql = "
    SELECT id_retur
    FROM pengajuan_retur
    WHERE id_detail = ?
      AND status IN ('menunggu', 'disetujui')
    LIMIT 1
";

$stmt = mysqli_prepare($koneksi, $sql);
mysqli_stmt_bind_param($stmt, 'i', $id_detail);
mysqli_stmt_execute($stmt);
$result = mysqli_stmt_get_result($stmt);
$retur_aktif = mysqli_fetch_assoc($result);
mysqli_stmt_close($stmt);

if ($retur_aktif) {
    kirim_json(false, 'Pengajuan retur untuk produk ini masih aktif.', null, 409);
}

// Bukti retur wajib diunggah.
if (!isset($_FILES['bukti_retur']) ||
    $_FILES['bukti_retur']['error'] !== UPLOAD_ERR_OK) {
    kirim_json(false, 'Bukti retur wajib diunggah.', null, 400);
}

$file = $_FILES['bukti_retur'];

if ($file['size'] > 5 * 1024 * 1024) {
    kirim_json(false, 'Ukuran bukti maksimal 5 MB.', null, 400);
}

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

$jenis_file = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png'
];

if (!isset($jenis_file[$mime])) {
    kirim_json(false, 'Bukti harus berupa JPG, JPEG, atau PNG.', null, 400);
}

// Simpan file dengan nama acak.
$folder = __DIR__ . '/../../uploads/retur/';

if (!is_dir($folder) && !mkdir($folder, 0755, true)) {
    kirim_json(false, 'Folder upload tidak dapat dibuat.', null, 500);
}

$nama_file = bin2hex(random_bytes(16)) . '.' . $jenis_file[$mime];
$tujuan = $folder . $nama_file;

if (!move_uploaded_file($file['tmp_name'], $tujuan)) {
    kirim_json(false, 'Gagal menyimpan bukti retur.', null, 500);
}

$path_bukti = 'uploads/retur/' . $nama_file;

// Simpan pengajuan ke database.
$sql = "
    INSERT INTO pengajuan_retur
    (id_detail, alasan, keterangan, bukti_retur, status, tanggal_pengajuan)
    VALUES (?, ?, ?, ?, 'menunggu', NOW())
";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    unlink($tujuan);
    kirim_json(false, 'Gagal menyiapkan pengajuan retur.', null, 500);
}

mysqli_stmt_bind_param(
    $stmt,
    'isss',
    $id_detail,
    $alasan,
    $keterangan,
    $path_bukti
);

if (!mysqli_stmt_execute($stmt)) {
    unlink($tujuan);
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal menyimpan pengajuan retur.', null, 500);
}

$id_retur = mysqli_insert_id($koneksi);
mysqli_stmt_close($stmt);

kirim_json(true, 'Pengajuan retur berhasil dikirim.', [
    'id_retur' => $id_retur,
    'bukti_retur' => $path_bukti
], 201);
