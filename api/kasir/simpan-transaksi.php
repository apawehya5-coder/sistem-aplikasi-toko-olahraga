<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
$user = wajib_role($koneksi, ['kasir']);
$data = ambil_input_json();

$items = $data['items'] ?? [];
$metode = strtolower(trim($data['metode'] ?? ''));
$uang_diterima = (float) ($data['uang_diterima'] ?? 0);

if (!is_array($items) || count($items) === 0) {
    kirim_json(false, 'Keranjang masih kosong.', null, 422);
}

if (!in_array($metode, ['tunai', 'qris', 'transfer'], true)) {
    kirim_json(false, 'Metode pembayaran tidak valid.', null, 422);
}

// Gabungkan produk yang ID-nya sama.
$keranjang = [];

foreach ($items as $item) {
    $id_produk = (int) ($item['id_produk'] ?? 0);
    $jumlah = (int) ($item['jumlah'] ?? 0);

    if ($id_produk <= 0 || $jumlah <= 0) {
        kirim_json(false, 'Data produk atau jumlah tidak valid.', null, 422);
    }

    if (!isset($keranjang[$id_produk])) {
        $keranjang[$id_produk] = 0;
    }

    $keranjang[$id_produk] += $jumlah;
}

mysqli_begin_transaction($koneksi);

try {
    $detail = [];
    $total = 0;

    $sql_produk = "
        SELECT
            p.id_produk,
            p.nama_produk,
            p.harga_jual,
            p.stok,
            p.status,
            p.id_kategori,
            (
                SELECT MAX(pr.diskon)
                FROM promo pr
                WHERE pr.status = 'aktif'
                  AND pr.berlaku_untuk IN ('offline', 'keduanya')
                  AND CURDATE() BETWEEN pr.tanggal_mulai
                                    AND pr.tanggal_selesai
                  AND (
                        pr.target_tipe = 'semua'
                        OR (pr.target_tipe = 'produk'
                            AND (
                                pr.target_id = p.id_produk
                                OR EXISTS (
                                    SELECT 1
                                    FROM promo_produk pp
                                    WHERE pp.id_promo = pr.id_promo
                                      AND pp.id_produk = p.id_produk
                                )
                            ))
                        OR (pr.target_tipe = 'kategori'
                            AND pr.target_id = p.id_kategori)
                  )
            ) AS diskon_promo
        FROM produk p
        WHERE p.id_produk = ?
        FOR UPDATE
    ";

    $stmt_produk = mysqli_prepare($koneksi, $sql_produk);

    foreach ($keranjang as $id_produk => $jumlah) {
        mysqli_stmt_bind_param($stmt_produk, 'i', $id_produk);
        mysqli_stmt_execute($stmt_produk);

        $produk = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt_produk));

        if (!$produk || $produk['status'] !== 'ready') {
            throw new Exception('Produk tidak tersedia.');
        }

        if ((int) $produk['stok'] < $jumlah) {
            throw new Exception(
                'Stok ' . $produk['nama_produk'] . ' tidak mencukupi.'
            );
        }

        $diskon = max(0, min(100, (float) ($produk['diskon_promo'] ?? 0)));

        $harga = round(
            (float) $produk['harga_jual'] * (1 - $diskon / 100),
            2
        );

        $subtotal = round($harga * $jumlah, 2);
        $total += $subtotal;

        $detail[] = [
            'id_produk' => $id_produk,
            'jumlah' => $jumlah,
            'harga' => $harga,
            'subtotal' => $subtotal
        ];
    }

    mysqli_stmt_close($stmt_produk);

    $total = round($total, 2);

    if ($metode === 'tunai' && $uang_diterima < $total) {
        throw new Exception('Uang diterima kurang dari total belanja.');
    }

    // Buat kode transaksi offline.
    $kode = 'OFF-' . date('YmdHis') . '-' . random_int(100, 999);
    $id_user = (int) $user['id_user'];

    // Simpan transaksi.
    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO transaksi
            (kode_transaksi, id_pelanggan, id_alamat,
             id_user_petugas, jenis_transaksi, tanggal,
             status_transaksi, total)
         VALUES (?, NULL, NULL, ?, 'toko', CURDATE(),
                 'transaksi berhasil', ?)"
    );

    mysqli_stmt_bind_param($stmt, 'sid', $kode, $id_user, $total);
    mysqli_stmt_execute($stmt);

    $id_transaksi = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    // Simpan detail dan kurangi stok.
    $stmt_detail = mysqli_prepare(
        $koneksi,
        "INSERT INTO detail_transaksi
            (id_transaksi, id_produk, id_varian,
             varian_snapshot, jumlah, harga_satuan, subtotal)
         VALUES (?, ?, NULL, NULL, ?, ?, ?)"
    );

    $stmt_stok = mysqli_prepare(
        $koneksi,
        "UPDATE produk
         SET stok = stok - ?
         WHERE id_produk = ? AND stok >= ?"
    );

    foreach ($detail as $item) {
        $id_produk = $item['id_produk'];
        $jumlah = $item['jumlah'];
        $harga = $item['harga'];
        $subtotal = $item['subtotal'];

        mysqli_stmt_bind_param(
            $stmt_detail,
            'iiidd',
            $id_transaksi,
            $id_produk,
            $jumlah,
            $harga,
            $subtotal
        );
        mysqli_stmt_execute($stmt_detail);

        mysqli_stmt_bind_param(
            $stmt_stok,
            'iii',
            $jumlah,
            $id_produk,
            $jumlah
        );
        mysqli_stmt_execute($stmt_stok);

        if (mysqli_stmt_affected_rows($stmt_stok) !== 1) {
            throw new Exception('Gagal memperbarui stok produk.');
        }
    }

    mysqli_stmt_close($stmt_detail);
    mysqli_stmt_close($stmt_stok);

    // Simpan pembayaran offline.
    $stmt_bayar = mysqli_prepare(
        $koneksi,
        "INSERT INTO pembayaran
            (id_transaksi, metode, jumlah_bayar, tanggal_bayar,
             status_pembayaran, bukti_pembayaran,
             konfirmasi_pelanggan, tanggal_konfirmasi,
             status_verifikasi, catatan_admin)
         VALUES (?, ?, ?, CURDATE(), 'lunas', NULL,
                 1, NOW(), 'disetujui', NULL)"
    );

    mysqli_stmt_bind_param(
        $stmt_bayar,
        'isd',
        $id_transaksi,
        $metode,
        $total
    );
    mysqli_stmt_execute($stmt_bayar);
    mysqli_stmt_close($stmt_bayar);

    mysqli_commit($koneksi);

    kirim_json(true, 'Transaksi offline berhasil disimpan.', [
        'id_transaksi' => $id_transaksi,
        'kode_transaksi' => $kode,
        'total' => $total,
        'uang_diterima' => $metode === 'tunai' ? $uang_diterima : $total,
        'kembalian' => $metode === 'tunai'
            ? round($uang_diterima - $total, 2)
            : 0
    ]);

} catch (Throwable $e) {
    mysqli_rollback($koneksi);
    error_log('[SIMPAN TRANSAKSI KASIR] ' . $e->getMessage());

    kirim_json(false, $e->getMessage(), null, 422);
}
