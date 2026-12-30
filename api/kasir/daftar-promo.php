<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['kasir']);

$sql = "
    SELECT
        p.id_promo,
        p.nama_promo,
        p.target_tipe,
        p.target_id,
        p.diskon,
        p.berlaku_untuk,
        p.tanggal_mulai,
        p.tanggal_selesai,
        CASE
            WHEN p.target_tipe = 'produk'
                THEN COALESCE(NULLIF(tp.nama_produk, ''), legacy_produk.nama_produk, 'Produk')
            WHEN p.target_tipe = 'kategori' THEN k.nama_kategori
            ELSE 'Semua Produk'
        END AS nama_target
    FROM promo p
    LEFT JOIN produk legacy_produk
        ON p.target_tipe = 'produk'
        AND p.target_id = legacy_produk.id_produk
    LEFT JOIN kategori k
        ON p.target_tipe = 'kategori'
        AND p.target_id = k.id_kategori
    LEFT JOIN (
        SELECT
            pp.id_promo,
            GROUP_CONCAT(pr.nama_produk ORDER BY pp.id_produk SEPARATOR ', ') AS nama_produk
        FROM promo_produk pp
        INNER JOIN produk pr ON pr.id_produk = pp.id_produk
        GROUP BY pp.id_promo
    ) tp
        ON tp.id_promo = p.id_promo
    WHERE p.status = 'aktif'
      AND p.berlaku_untuk IN ('offline', 'keduanya')
      AND CURDATE() BETWEEN p.tanggal_mulai AND p.tanggal_selesai
    ORDER BY p.tanggal_mulai ASC, p.id_promo DESC
";

$hasil = mysqli_query($koneksi, $sql);

if (!$hasil) {
    kirim_json(false, 'Gagal mengambil promo aktif.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $items[] = $row;
}

kirim_json(true, 'Daftar promo aktif berhasil dimuat.', [
    'items' => $items,
    'total' => count($items)
]);
