<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['staff Gudang']);

$data = ambil_input_json();

$id_produk = (int) ($data['id_produk'] ?? 0);
$jenis = strtolower(trim($data['jenis'] ?? ''));
$jumlah = (int) ($data['jumlah'] ?? 0);
$tanggal = trim($data['tanggal'] ?? '');
$keterangan = trim($data['keterangan'] ?? '');

if ($id_produk <= 0 || $jumlah <= 0) {
    kirim_json(false, 'Produk dan jumlah harus valid.', null, 400);
}

if (!in_array($jenis, ['masuk', 'keluar'], true)) {
    kirim_json(false, 'Jenis mutasi tidak valid.', null, 400);
}

$date = DateTime::createFromFormat('Y-m-d', $tanggal);

if (!$date || $date->format('Y-m-d') !== $tanggal) {
    kirim_json(false, 'Tanggal mutasi tidak valid.', null, 400);
}

if (strlen($keterangan) > 200) {
    kirim_json(false, 'Keterangan maksimal 200 karakter.', null, 400);
}

mysqli_begin_transaction($koneksi);

try {
    // Kunci baris produk agar stok tidak berubah bersamaan
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT stok FROM produk WHERE id_produk = ? FOR UPDATE"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_produk);
    mysqli_stmt_execute($stmt);

    $produk = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$produk) {
        throw new Exception('Produk tidak ditemukan.');
    }

    $stok_sekarang = (int) $produk['stok'];

    if ($jenis === 'keluar' && $jumlah > $stok_sekarang) {
        throw new Exception('Stok tidak mencukupi untuk mutasi keluar.');
    }

    if ($jenis === 'masuk') {
        $stok_baru = $stok_sekarang + $jumlah;
    } else {
        $stok_baru = $stok_sekarang - $jumlah;
    }

    // Perbarui stok produk
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE produk SET stok = ? WHERE id_produk = ?"
    );

    mysqli_stmt_bind_param($stmt, 'ii', $stok_baru, $id_produk);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    // Simpan riwayat mutasi
    $id_user = (int) $user['id_user'];

    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO mutasi_stok
        (id_produk, id_user, tanggal, jenis_mutasi, jumlah, keterangan)
        VALUES (?, ?, ?, ?, ?, ?)"
    );

    mysqli_stmt_bind_param(
        $stmt,
        'iissis',
        $id_produk,
        $id_user,
        $tanggal,
        $jenis,
        $jumlah,
        $keterangan
    );

    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Mutasi berhasil disimpan dan stok diperbarui.', [
        'stok_baru' => $stok_baru
    ]);

} catch (Throwable $e) {
    mysqli_rollback($koneksi);

    $pesan = $e instanceof mysqli_sql_exception
        ? 'Terjadi kesalahan database saat menyimpan mutasi.'
        : $e->getMessage();

    kirim_json(false, $pesan, null, 400);
}