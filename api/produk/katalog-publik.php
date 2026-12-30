<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$gender = strtolower(trim($_GET['gender'] ?? ''));
$olahraga = strtolower(trim($_GET['olahraga'] ?? ''));
$kategori = filter_input(INPUT_GET, 'id_kategori', FILTER_VALIDATE_INT);
$promoId = filter_input(INPUT_GET, 'promo_id', FILTER_VALIDATE_INT);
$keyword = trim($_GET['q'] ?? '');

if (!in_array($gender, ['', 'men', 'women'], true)) {
    kirim_json(false, 'Filter gender tidak valid.', null, 400);
}

if ($kategori === false || $kategori === null) {
    $kategori = 0;
}

if ($promoId === null) {
    $promoId = 0;
}

if (
    $kategori < 0 ||
    $promoId === false ||
    $promoId < 0 ||
    strlen($olahraga) > 50 ||
    strlen($keyword) > 100
) {
    kirim_json(false, 'Filter tidak valid.', null, 400);
}

$sql = "
    SELECT
        p.id_produk,
        p.id_kategori,
        k.nama_kategori,
        p.nama_produk,
        p.target_gender,
        p.jenis_olahraga,
        p.harga_jual,
        p.promo,
        p.stok,
        p.deskripsi,
        p.gambar,
        p.created_at,

        CASE
            WHEN p.created_at >= NOW() - INTERVAL 7 DAY
            THEN 1 ELSE 0
        END AS is_new,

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

    FROM produk p
    LEFT JOIN kategori k
        ON p.id_kategori = k.id_kategori

    WHERE p.status = 'ready'
      AND (
          ? = ''
          OR (? = 'men' AND p.target_gender IN ('men', 'unisex'))
          OR (? = 'women' AND p.target_gender IN ('women', 'unisex'))
      )
      AND (? = '' OR p.jenis_olahraga = ?)
      AND (? = 0 OR p.id_kategori = ?)
      AND (? = '' OR p.nama_produk LIKE ?)
      AND (
          ? = 0
          OR EXISTS (
              SELECT 1
              FROM promo promo_filter
              WHERE promo_filter.id_promo = ?
                AND promo_filter.status = 'aktif'
                AND promo_filter.berlaku_untuk IN ('online', 'keduanya')
                AND CURDATE() BETWEEN promo_filter.tanggal_mulai
                                  AND promo_filter.tanggal_selesai
                AND (
                    promo_filter.target_tipe = 'semua'
                    OR (
                        promo_filter.target_tipe = 'produk'
                        AND (
                            promo_filter.target_id = p.id_produk
                            OR EXISTS (
                                SELECT 1
                                FROM promo_produk pp
                                WHERE pp.id_promo = promo_filter.id_promo
                                  AND pp.id_produk = p.id_produk
                            )
                        )
                    )
                    OR (
                        promo_filter.target_tipe = 'kategori'
                        AND promo_filter.target_id = p.id_kategori
                    )
                )
          )
      )

    ORDER BY p.created_at DESC, p.id_produk DESC
";

$stmt = mysqli_prepare($koneksi, $sql);

if (!$stmt) {
    kirim_json(false, 'Gagal menyiapkan katalog produk.', null, 500);
}

$keywordLike = '%' . $keyword . '%';

mysqli_stmt_bind_param(
    $stmt,
    'sssssiissii',
    $gender,
    $gender,
    $gender,
    $olahraga,
    $olahraga,
    $kategori,
    $kategori,
    $keyword,
    $keywordLike,
    $promoId,
    $promoId
);

if (!mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal mengambil katalog produk.', null, 500);
}

$result = mysqli_stmt_get_result($stmt);

if (!$result) {
    mysqli_stmt_close($stmt);
    kirim_json(false, 'Gagal membaca katalog produk.', null, 500);
}

$produk = [];

while ($row = mysqli_fetch_assoc($result)) {
    $hargaJual = (float) $row['harga_jual'];
    $hargaPromoProduk = (float) $row['promo'];
    $diskonKampanye = (float) $row['diskon_kampanye'];

    $hargaAkhir = $hargaJual;

    if (
        $hargaPromoProduk > 0 &&
        $hargaPromoProduk < $hargaAkhir
    ) {
        $hargaAkhir = $hargaPromoProduk;
    }

    if ($diskonKampanye > 0) {
        $hargaKampanye = $hargaJual *
            (1 - ($diskonKampanye / 100));

        if ($hargaKampanye < $hargaAkhir) {
            $hargaAkhir = $hargaKampanye;
        }
    }

    $row['id_produk'] = (int) $row['id_produk'];
    $row['id_kategori'] = (int) $row['id_kategori'];
    $row['harga_jual'] = $hargaJual;
    $row['promo'] = $hargaPromoProduk;
    $row['stok'] = (int) $row['stok'];
    $row['is_new'] = (int) $row['is_new'];
    $row['diskon_kampanye'] = $diskonKampanye;
    $row['harga_akhir'] = round($hargaAkhir, 2);

    $produk[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(
    true,
    'Katalog produk berhasil diambil.',
    $produk
);
