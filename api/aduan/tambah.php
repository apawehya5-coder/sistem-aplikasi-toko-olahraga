<?php
/**
 * POST: Pelanggan mengirim aduan.
 */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_transaksi = (int) ($input['id_transaksi'] ?? 0);
$id_detail = isset($input['id_detail']) && $input['id_detail'] !== ''
    ? (int) $input['id_detail']
    : null;
$isi_aduan = trim(ambil_teks($input, 'isi_aduan'));

if ($id_transaksi <= 0 || $isi_aduan === '') {
    kirim_json(false, 'Pesanan dan isi aduan wajib diisi.', null, 400);
}

// Pastikan pesanan milik pelanggan yang sedang login.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT p.id_pelanggan
     FROM transaksi t
     JOIN pelanggan p ON t.id_pelanggan = p.id_pelanggan
     WHERE t.id_transaksi = ?
       AND p.id_user = ?
       AND t.jenis_transaksi = 'online'
     LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'ii', $id_transaksi, $user['id_user']);
mysqli_stmt_execute($stmt);
$pelanggan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if (!$pelanggan) {
    kirim_json(false, 'Pesanan tidak ditemukan.', null, 404);
}

// Jika pelanggan memilih produk tertentu, pastikan produk berasal
// dari pesanan yang sama.
if ($id_detail !== null) {
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_detail
         FROM detail_transaksi
         WHERE id_detail = ? AND id_transaksi = ?
         LIMIT 1"
    );

    mysqli_stmt_bind_param($stmt, 'ii', $id_detail, $id_transaksi);
    mysqli_stmt_execute($stmt);
    $detail = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$detail) {
        kirim_json(false, 'Produk tidak sesuai dengan pesanan.', null, 400);
    }
}

// Cegah pengajuan aduan ganda selama aduan sebelumnya belum dibalas.
$stmt = mysqli_prepare(
    $koneksi,
    "SELECT id_aduan
     FROM aduan_pelanggan
     WHERE id_transaksi = ?
       AND status = 'menunggu'
     LIMIT 1"
);

mysqli_stmt_bind_param($stmt, 'i', $id_transaksi);
mysqli_stmt_execute($stmt);
$aduan_aktif = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if ($aduan_aktif) {
    kirim_json(
        false,
        'Masih ada aduan yang menunggu tanggapan Admin Online.',
        null,
        409
    );
}

// Simpan aduan.
$id_pelanggan = (int) $pelanggan['id_pelanggan'];

$stmt = mysqli_prepare(
    $koneksi,
    "INSERT INTO aduan_pelanggan
     (id_pelanggan, id_transaksi, id_detail, isi_aduan, status)
     VALUES (?, ?, ?, ?, 'menunggu')"
);

mysqli_stmt_bind_param(
    $stmt,
    'iiis',
    $id_pelanggan,
    $id_transaksi,
    $id_detail,
    $isi_aduan
);

$berhasil = mysqli_stmt_execute($stmt);

if (!$berhasil) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal menyimpan aduan.', null, 500);
}

$id_aduan = mysqli_insert_id($koneksi);
mysqli_stmt_close($stmt);

kirim_json(true, 'Aduan berhasil dikirim.', [
    'id_aduan' => $id_aduan
], 201);
