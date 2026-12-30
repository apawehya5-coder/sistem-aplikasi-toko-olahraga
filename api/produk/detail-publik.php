<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');

$id_produk = filter_input(INPUT_GET, 'id_produk', FILTER_VALIDATE_INT);

if (!$id_produk || $id_produk <= 0) {
    kirim_json(false, 'ID produk tidak valid.', null, 400);
}

// Ambil detail produk.
$query = mysqli_prepare(
    $koneksi,
    "SELECT
        p.id_produk,
        p.id_kategori,
        k.nama_kategori,
        p.nama_produk,
        p.harga_jual,
        p.promo,
        p.stok,
        p.deskripsi,
        p.gambar,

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
    WHERE p.id_produk = ?
      AND p.status = 'ready'
    LIMIT 1"
);

if (!$query) {
    kirim_json(false, 'Gagal menyiapkan detail produk.', null, 500);
}

mysqli_stmt_bind_param($query, 'i', $id_produk);
mysqli_stmt_execute($query);

$result = mysqli_stmt_get_result($query);
$produk = mysqli_fetch_assoc($result);

mysqli_stmt_close($query);

if (!$produk) {
    kirim_json(false, 'Produk tidak ditemukan.', null, 404);
}

// Ambil foto tambahan dari tabel gambar_produk.
$queryGambar = mysqli_prepare(
    $koneksi,
    "SELECT
        gp.id_gambar,
        gp.nama_gambar,
        gp.urutan,
        gp.id_varian,
        vp.label_varian
     FROM gambar_produk gp
     LEFT JOIN varian_produk vp
        ON vp.id_varian = gp.id_varian
     WHERE gp.id_produk = ?
     ORDER BY gp.urutan ASC, gp.id_gambar ASC"
);

if (!$queryGambar) {
    kirim_json(false, 'Gagal mengambil galeri produk.', null, 500);
}

mysqli_stmt_bind_param($queryGambar, 'i', $id_produk);
mysqli_stmt_execute($queryGambar);

$resultGambar = mysqli_stmt_get_result($queryGambar);

$galeri = [];

while ($gambar = mysqli_fetch_assoc($resultGambar)) {
    $gambar['id_gambar'] = (int) $gambar['id_gambar'];
    $gambar['id_varian'] = $gambar['id_varian'] === null
        ? null
        : (int) $gambar['id_varian'];
    $galeri[] = $gambar;
}

mysqli_stmt_close($queryGambar);

// Hitung harga akhir.
$hargaJual = (float) $produk['harga_jual'];
$hargaPromoProduk = (float) $produk['promo'];
$diskonKampanye = (float) $produk['diskon_kampanye'];

$hargaAkhir = $hargaJual;

// Promo lama berupa harga khusus produk.
if ($hargaPromoProduk > 0 && $hargaPromoProduk < $hargaAkhir) {
    $hargaAkhir = $hargaPromoProduk;
}

// Promo kampanye berupa persentase diskon.
if ($diskonKampanye > 0) {
    $hargaKampanye = $hargaJual *
        (1 - ($diskonKampanye / 100));

    if ($hargaKampanye < $hargaAkhir) {
        $hargaAkhir = $hargaKampanye;
    }
}

$produk['harga_akhir'] = round($hargaAkhir, 2);
$produk['diskon_kampanye'] = $diskonKampanye;
$produk['galeri'] = $galeri;

kirim_json(
    true,
    'Detail produk berhasil diambil.',
    $produk
);