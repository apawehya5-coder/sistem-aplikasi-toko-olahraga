<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['pelanggan']);

$id_user = (int) $user['id_user'];

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        kr.id_keranjang,
        kr.id_produk,
        kr.id_varian,
        kr.jumlah,
        p.nama_produk,
        p.harga_jual,
        p.promo,
        p.gambar,
        p.id_kategori,
        k.nama_kategori,
        vp.label_varian,
        vp.stok AS stok_varian,

        COALESCE((
            SELECT MAX(pm.diskon)
            FROM promo pm
            WHERE pm.status = 'aktif'
              AND CURDATE() BETWEEN pm.tanggal_mulai
                                AND pm.tanggal_selesai
              AND pm.berlaku_untuk IN ('online', 'keduanya')
              AND (
                  pm.target_tipe = 'semua'
                  OR (
                      pm.target_tipe = 'produk'
                      AND (
                          pm.target_id = p.id_produk
                          OR EXISTS (
                              SELECT 1
                              FROM promo_produk pp
                              WHERE pp.id_promo = pm.id_promo
                                AND pp.id_produk = p.id_produk
                          )
                      )
                  )
                  OR (
                      pm.target_tipe = 'kategori'
                      AND pm.target_id = p.id_kategori
                  )
              )
        ), 0) AS diskon_kampanye

    FROM keranjang kr
    INNER JOIN produk p ON kr.id_produk = p.id_produk
    LEFT JOIN kategori k ON p.id_kategori = k.id_kategori
    LEFT JOIN varian_produk vp ON kr.id_varian = vp.id_varian
    WHERE kr.id_user = ?
    ORDER BY kr.created_at DESC"
);

if (!$stmt) {
    kirim_json(false, 'Gagal mengambil keranjang.', null, 500);
}

mysqli_stmt_bind_param($stmt, 'i', $id_user);
mysqli_stmt_execute($stmt);

$result = mysqli_stmt_get_result($stmt);

$items = [];
$total = 0;

while ($row = mysqli_fetch_assoc($result)) {
    $row['id_keranjang'] = (int) $row['id_keranjang'];
    $row['id_produk'] = (int) $row['id_produk'];
    $row['id_varian'] = (int) $row['id_varian'];
    $row['jumlah'] = (int) $row['jumlah'];
    $row['stok'] = (int) $row['stok_varian'];

    $hargaJual = (float) $row['harga_jual'];
    $hargaPromoProduk = (float) $row['promo'];
    $diskonKampanye = (float) $row['diskon_kampanye'];

    $hargaAkhir = $hargaJual;

    if ($hargaPromoProduk > 0 && $hargaPromoProduk < $hargaAkhir) {
        $hargaAkhir = $hargaPromoProduk;
    }

    if ($diskonKampanye > 0) {
        $hargaKampanye = $hargaJual * (1 - ($diskonKampanye / 100));

        if ($hargaKampanye < $hargaAkhir) {
            $hargaAkhir = $hargaKampanye;
        }
    }

    $row['harga_akhir'] = round($hargaAkhir, 2);
    $row['diskon_kampanye'] = $diskonKampanye;
    $row['subtotal'] = round($hargaAkhir * $row['jumlah'], 2);

    $total += $row['subtotal'];
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Keranjang berhasil diambil.', [
    'items' => $items,
    'total_item' => count($items),
    'total_harga' => round($total, 2)
]);
