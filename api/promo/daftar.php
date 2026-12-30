<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin online']);

$sql = "
    SELECT
        p.id_promo,
        p.nama_promo,
        p.deskripsi_promo,
        p.target_tipe,
        p.target_id,
        p.diskon,
        p.berlaku_untuk,
        p.tanggal_mulai,
        p.tanggal_selesai,
        p.status,
        CASE
            WHEN p.status = 'nonaktif' THEN 'Nonaktif'
            WHEN CURDATE() < p.tanggal_mulai THEN 'Terjadwal'
            WHEN CURDATE() > p.tanggal_selesai THEN 'Berakhir'
            ELSE 'Aktif'
        END AS status_periode,
        CASE
            WHEN p.target_tipe = 'produk'
                THEN COALESCE(NULLIF(tp.nama_produk, ''), legacy_produk.nama_produk, 'Produk tidak ditemukan')
            WHEN p.target_tipe = 'kategori'
                THEN COALESCE(k.nama_kategori, 'Kategori tidak ditemukan')
            ELSE 'Semua Produk'
        END AS nama_target,
        CASE
            WHEN p.target_tipe = 'produk' THEN
                COALESCE(NULLIF(tp.target_produk_ids, ''), CAST(p.target_id AS CHAR))
            ELSE NULL
        END AS target_produk_ids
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
            GROUP_CONCAT(pp.id_produk ORDER BY pp.id_produk SEPARATOR ',') AS target_produk_ids,
            GROUP_CONCAT(pr.nama_produk ORDER BY pp.id_produk SEPARATOR ', ') AS nama_produk
        FROM promo_produk pp
        INNER JOIN produk pr ON pr.id_produk = pp.id_produk
        GROUP BY pp.id_promo
    ) tp
        ON tp.id_promo = p.id_promo
    ORDER BY p.created_at DESC, p.id_promo DESC
";

$hasil = mysqli_query($koneksi, $sql);

if (!$hasil) {
    error_log('[PROMO DAFTAR] ' . mysqli_error($koneksi));
    kirim_json(false, 'Gagal mengambil data promo.', null, 500);
}

$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $row['id_promo'] = (int) $row['id_promo'];
    $row['target_id'] = $row['target_id'] === null
        ? null
        : (int) $row['target_id'];
    $row['target_ids'] = empty($row['target_produk_ids'])
        ? []
        : array_map('intval', explode(',', $row['target_produk_ids']));
    $row['diskon'] = (float) $row['diskon'];
    unset($row['target_produk_ids']);
    $items[] = $row;
}

kirim_json(true, 'Data promo berhasil diambil.', [
    'items' => $items,
    'total' => count($items)
]);
