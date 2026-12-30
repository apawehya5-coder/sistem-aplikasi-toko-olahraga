<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin']);

$input = ambil_input_json();
$id = trim(ambil_teks($input, 'id_produk'));

if ($id === '' || !ctype_digit($id) || (int)$id <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 422);
}

$id = (int)$id;

mysqli_begin_transaction($koneksi);

try {
    // Ambil produk.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_produk, gambar
         FROM produk
         WHERE id_produk = ?
         FOR UPDATE"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id);
    mysqli_stmt_execute($stmt);

    $produk = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$produk) {
        throw new Exception('Produk tidak ditemukan.');
    }

    // Riwayat transaksi dan mutasi stok harus tetap dipertahankan.
    $tabel_pelindung = [
        'detail_transaksi' => 'id_produk',
        'mutasi_stok' => 'id_produk'
    ];

    foreach ($tabel_pelindung as $tabel => $kolom) {
        $sql = "SELECT COUNT(*) AS jumlah
                FROM `$tabel`
                WHERE `$kolom` = ?";

        $stmt = mysqli_prepare($koneksi, $sql);
        mysqli_stmt_bind_param($stmt, 'i', $id);
        mysqli_stmt_execute($stmt);

        $hasil = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
        mysqli_stmt_close($stmt);

        if ((int)$hasil['jumlah'] > 0) {
            throw new Exception(
                'Produk tidak dapat dihapus karena memiliki riwayat ' .
                ($tabel === 'detail_transaksi' ? 'transaksi.' : 'mutasi stok.')
            );
        }
    }

    // Hapus data keranjang dan wishlist terkait.
    foreach (['keranjang', 'wishlist'] as $tabel) {
        $stmt = mysqli_prepare(
            $koneksi,
            "DELETE FROM `$tabel` WHERE id_produk = ?"
        );

        mysqli_stmt_bind_param($stmt, 'i', $id);
        mysqli_stmt_execute($stmt);
        mysqli_stmt_close($stmt);
    }

    // Hapus varian produk.
    $stmt = mysqli_prepare(
        $koneksi,
        "DELETE FROM varian_produk WHERE id_produk = ?"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    // Hapus produk.
    $stmt = mysqli_prepare(
        $koneksi,
        "DELETE FROM produk WHERE id_produk = ?"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    // Hapus gambar setelah transaksi database berhasil.
    if (!empty($produk['gambar'])) {
        $folder = __DIR__ . '/../../uploads/products/';
        $path = $folder . basename($produk['gambar']);

        if (is_file($path)) {
            unlink($path);
        }
    }

    kirim_json(true, 'Produk dan seluruh variannya berhasil dihapus.');

} catch (Throwable $e) {
    mysqli_rollback($koneksi);

    $status = $e->getMessage() === 'Produk tidak ditemukan.' ? 404 : 409;

    kirim_json(false, $e->getMessage(), null, $status);
}
