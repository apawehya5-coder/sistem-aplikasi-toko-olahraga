<?php
/**
 * GET: Statistik dashboard Admin/Pemilik.
 */

require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin']);

$hari_ini = date('Y-m-d');
$awal_bulan = date('Y-m-01');
$akhir_bulan = date('Y-m-t');

// 1. PENJUALAN HARI INI
// Menghitung transaksi yang sudah berhasil dibayar.
$stmt = mysqli_prepare($koneksi, "
    SELECT COALESCE(SUM(total), 0) AS total
    FROM transaksi
    WHERE tanggal = ?
      AND status_transaksi IN (
          'transaksi berhasil',
          'diproses',
          'dikirim',
          'selesai'
      )
");

mysqli_stmt_bind_param($stmt, 's', $hari_ini);
mysqli_stmt_execute($stmt);
$penjualan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);


// 2. PESANAN BARU
// Pesanan online yang sudah dibayar dan siap diproses.
$stmt = mysqli_prepare($koneksi, "
    SELECT COUNT(*) AS total
    FROM transaksi
    WHERE tanggal = ?
      AND jenis_transaksi = 'online'
      AND status_transaksi = 'transaksi berhasil'
");

mysqli_stmt_bind_param($stmt, 's', $hari_ini);
mysqli_stmt_execute($stmt);
$pesanan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);


// 3. RETUR MENUNGGU
$stmt = mysqli_prepare($koneksi, "
    SELECT COUNT(*) AS total
    FROM pengajuan_retur
    WHERE status = 'menunggu'
");

mysqli_stmt_execute($stmt);
$retur = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);


// 4. RINGKASAN DARI LAPORAN BULANAN TERBIT
$stmt = mysqli_prepare($koneksi, "
    SELECT kas_masuk, kas_keluar, arus_kas_bersih
    FROM laporan_keuangan_terbit
    WHERE periode = 'bulanan'
      AND tanggal_mulai = ?
      AND tanggal_akhir = ?
    ORDER BY tanggal_terbit DESC, id_laporan DESC
    LIMIT 1
");

mysqli_stmt_bind_param($stmt, 'ss', $awal_bulan, $akhir_bulan);
mysqli_stmt_execute($stmt);
$laporan_keuangan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);


// 5. PENJUALAN TUJUH HARI TERAKHIR
$tujuh_hari_lalu = date('Y-m-d', strtotime('-6 days'));

$stmt = mysqli_prepare($koneksi, "
    SELECT
        tanggal,
        COALESCE(SUM(total), 0) AS total
    FROM transaksi
    WHERE tanggal BETWEEN ? AND ?
      AND status_transaksi IN (
          'transaksi berhasil',
          'diproses',
          'dikirim',
          'selesai'
      )
    GROUP BY tanggal
    ORDER BY tanggal ASC
");

mysqli_stmt_bind_param($stmt, 'ss', $tujuh_hari_lalu, $hari_ini);
mysqli_stmt_execute($stmt);

$hasil_grafik = mysqli_stmt_get_result($stmt);

$penjualan_harian = [];

while ($row = mysqli_fetch_assoc($hasil_grafik)) {
    $penjualan_harian[$row['tanggal']] = (float) $row['total'];
}

mysqli_stmt_close($stmt);


// 6. MEMBUAT DATA TUJUH HARI
// Termasuk tanggal yang tidak memiliki transaksi.
$grafik = [];

for ($i = 6; $i >= 0; $i--) {
    $tanggal = date('Y-m-d', strtotime("-$i days"));

    $grafik[] = [
        'tanggal' => $tanggal,
        'hari' => date('D', strtotime($tanggal)),
        'total' => $penjualan_harian[$tanggal] ?? 0
    ];
}


// 7. RESPONS API
$data = [
    'penjualan_hari_ini' => (float) $penjualan['total'],
    'pesanan_baru' => (int) $pesanan['total'],
    'retur_menunggu' => (int) $retur['total'],
    'retur_tersedia' => true,
    'laporan_bulanan_terbit' => is_array($laporan_keuangan),
    'kas_masuk_bulan_ini' => $laporan_keuangan['kas_masuk'] ?? null,
    'kas_keluar_bulan_ini' => $laporan_keuangan['kas_keluar'] ?? null,
    'arus_kas_bersih_bulan_ini' => $laporan_keuangan['arus_kas_bersih'] ?? null,
    'grafik_penjualan' => $grafik
];

kirim_json(
    true,
    'Statistik dashboard berhasil diambil.',
    $data
);
