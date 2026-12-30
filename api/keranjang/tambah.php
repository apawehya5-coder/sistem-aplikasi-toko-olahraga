<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['pelanggan']);
$input = ambil_input_json();

$id_user = (int) $user['id_user'];
$id_produk = filter_var($input['id_produk'] ?? null, FILTER_VALIDATE_INT);
$id_varian = filter_var($input['id_varian'] ?? null, FILTER_VALIDATE_INT);
$jumlah = filter_var($input['jumlah'] ?? 1, FILTER_VALIDATE_INT);

if (!$id_produk || $id_produk <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 400);
}

if (!$id_varian || $id_varian <= 0) {
    kirim_json(false, 'Silakan pilih varian produk.', null, 400);
}

if (!$jumlah || $jumlah <= 0) {
    kirim_json(false, 'Jumlah produk minimal 1.', null, 400);
}

mysqli_begin_transaction($koneksi);

try {
    // Kunci dan periksa varian serta produk.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT vp.id_varian, vp.stok
         FROM varian_produk vp
         INNER JOIN produk p ON p.id_produk = vp.id_produk
         WHERE vp.id_varian = ?
           AND vp.id_produk = ?
           AND vp.status = 'aktif'
           AND p.status = 'ready'
         FOR UPDATE"
    );

    if (!$stmt) {
        throw new Exception('Gagal memeriksa varian produk.');
    }

    mysqli_stmt_bind_param($stmt, 'ii', $id_varian, $id_produk);
    mysqli_stmt_execute($stmt);

    $varian = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$varian) {
        throw new Exception('Varian produk tidak ditemukan atau tidak tersedia.');
    }

    $stok = (int) $varian['stok'];

    if ($stok <= 0) {
        throw new Exception('Stok varian ini sedang habis.');
    }

    // Periksa apakah varian sudah ada di keranjang pengguna.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_keranjang, jumlah
         FROM keranjang
         WHERE id_user = ?
           AND id_varian = ?
         FOR UPDATE"
    );

    if (!$stmt) {
        throw new Exception('Gagal memeriksa keranjang.');
    }

    mysqli_stmt_bind_param($stmt, 'ii', $id_user, $id_varian);
    mysqli_stmt_execute($stmt);

    $keranjang = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $jumlah_lama = $keranjang ? (int) $keranjang['jumlah'] : 0;
    $jumlah_akhir = $jumlah_lama + $jumlah;

    if ($jumlah_akhir > $stok) {
        throw new Exception(
            'Jumlah melebihi stok varian. Stok tersedia: ' . $stok
        );
    }

    if ($keranjang) {
        $stmt = mysqli_prepare(
            $koneksi,
            "UPDATE keranjang
             SET jumlah = ?
             WHERE id_keranjang = ?
               AND id_user = ?"
        );

        if (!$stmt) {
            throw new Exception('Gagal memperbarui keranjang.');
        }

        $id_keranjang = (int) $keranjang['id_keranjang'];

        mysqli_stmt_bind_param(
            $stmt,
            'iii',
            $jumlah_akhir,
            $id_keranjang,
            $id_user
        );
    } else {
        $stmt = mysqli_prepare(
            $koneksi,
            "INSERT INTO keranjang
                (id_user, id_produk, id_varian, jumlah)
             VALUES (?, ?, ?, ?)"
        );

        if (!$stmt) {
            throw new Exception('Gagal menambahkan produk ke keranjang.');
        }

        mysqli_stmt_bind_param(
            $stmt,
            'iiii',
            $id_user,
            $id_produk,
            $id_varian,
            $jumlah
        );
    }

    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    mysqli_commit($koneksi);

    kirim_json(true, 'Produk berhasil ditambahkan ke keranjang.', [
        'id_produk' => $id_produk,
        'id_varian' => $id_varian,
        'jumlah' => $jumlah_akhir
    ]);

} catch (Throwable $e) {
    mysqli_rollback($koneksi);

    kirim_json(false, $e->getMessage(), null, 400);
}
