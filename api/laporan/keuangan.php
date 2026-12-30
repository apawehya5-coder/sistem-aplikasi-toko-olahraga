<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
wajib_role($koneksi, ['admin']);

$tanggal_dari = $_GET['dari'] ?? '2000-01-01';
$tanggal_sampai = $_GET['sampai'] ?? date('Y-m-d');

if (!is_string($tanggal_dari) || !is_string($tanggal_sampai)) {
    kirim_json(false, 'Filter tanggal tidak valid.', null, 422);
}

function tanggal_valid_arsip_keuangan($tanggal)
{
    $format = DateTime::createFromFormat('!Y-m-d', $tanggal);
    return $format && $format->format('Y-m-d') === $tanggal;
}

if (
    !tanggal_valid_arsip_keuangan($tanggal_dari) ||
    !tanggal_valid_arsip_keuangan($tanggal_sampai)
) {
    kirim_json(false, 'Format tanggal tidak valid.', null, 422);
}

if ($tanggal_dari > $tanggal_sampai) {
    kirim_json(false, 'Tanggal awal tidak boleh melebihi tanggal akhir.', null, 422);
}

$stmt = mysqli_prepare(
    $koneksi,
    "SELECT
        id_laporan,
        nama_penerbit,
        periode,
        tanggal_mulai,
        tanggal_akhir,
        omzet_terverifikasi,
        kas_masuk,
        kas_keluar,
        arus_kas_bersih,
        data_snapshot,
        tanggal_terbit
     FROM laporan_keuangan_terbit
     WHERE tanggal_mulai BETWEEN ? AND ?
     ORDER BY tanggal_mulai DESC, tanggal_terbit DESC, id_laporan DESC"
);
mysqli_stmt_bind_param($stmt, 'ss', $tanggal_dari, $tanggal_sampai);
mysqli_stmt_execute($stmt);
$hasil = mysqli_stmt_get_result($stmt);
$items = [];

while ($row = mysqli_fetch_assoc($hasil)) {
    try {
        $snapshot = json_decode($row['data_snapshot'], true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        mysqli_stmt_close($stmt);
        error_log('[ARSIP LAPORAN KEUANGAN] ' . $error->getMessage());
        kirim_json(false, 'Snapshot laporan keuangan tidak dapat dibaca.', null, 500);
    }

    $row['id_laporan'] = (int) $row['id_laporan'];
    $row['data_snapshot'] = $snapshot;
    $items[] = $row;
}

mysqli_stmt_close($stmt);

kirim_json(true, 'Riwayat laporan keuangan berhasil dimuat.', [
    'periode' => [
        'dari' => $tanggal_dari,
        'sampai' => $tanggal_sampai
    ],
    'total_laporan' => count($items),
    'laporan' => $items
]);
