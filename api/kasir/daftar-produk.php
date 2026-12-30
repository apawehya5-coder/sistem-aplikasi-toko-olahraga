<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['kasir']);

$cari = trim($_GET['cari'] ?? '');

$sql = "
    SELECT
        p.id_produk,
        p.nama_produk,
        p.harga_jual,
        p.stok,
        p.gambar,
        k.nama_kategori,
        p.promo AS promo_produk,
        (
            SELECT MAX(pr.diskon)
            FROM promo pr
            WHERE pr.status = 'aktif'
              AND pr.berlaku_untuk IN ('offline', 'keduanya')
              AND CURDATE() BETWEEN pr.tanggal_mulai
                                  AND pr.tanggal_selesai
              AND (
                    pr.target_tipe = 'semua'
                    OR (
                        pr.target_tipe = 'produk'
                        AND (
                            pr.target_id = p.id_produk
                            OR EXISTS (
                                SELECT 1
                                FROM promo_produk pp
                                WHERE pp.id_promo = pr.id_promo
                                  AND pp.id_produk = p.id_produk
                            )
                        )
                    )
                    OR (
                        pr.target_tipe = 'kategori'
                        AND pr.target_id = p.id_kategori
                    )
              )
        ) AS diskon_promo
    FROM produk p
    LEFT JOIN kategori k
        ON p.id_kategori = k.id_kategori
    WHERE p.status = 'ready'
";

if ($cari !== '') {
    $sql .= " AND p.nama_produk LIKE ?";
}

$sql .= " ORDER BY p.nama_produk ASC";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan data produk.', null, 500);
}

if ($cari !== '') {
    $keyword = '%' . $cari . '%';
    mysqli_stmt_bind_param($stmt, 's', $keyword);
}

mysqli_stmt_execute($stmt);

$hasil = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    $diskon = (float) ($row['diskon_promo'] ?? 0);
$diskon = max(0, min(100, $diskon));

    $row['diskon_aktif'] = $diskon;
    $row['harga_setelah_diskon'] = round(
        (float) $row['harga_jual'] * (1 - $diskon / 100),
        2
    );

    unset($row['diskon_promo'], $row['promo_produk']);

    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Data produk berhasil diambil.', [
    'items' => $items,
    'total_produk' => count($items)
]);
