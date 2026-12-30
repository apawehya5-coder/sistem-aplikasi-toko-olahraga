<?php
function konfigurasi_pembayaran()
{
    $konfigurasi = require __DIR__ . '/../config/pembayaran.php';

    if (!is_array($konfigurasi)) {
        throw new RuntimeException('Konfigurasi pembayaran tidak valid.');
    }

    $qris = $konfigurasi['qris'] ?? [];
    $namaFileQris = trim((string) ($qris['file'] ?? ''));
    $fileQrisValid = preg_match('/^[a-zA-Z0-9._-]+$/', $namaFileQris) === 1;
    $pathQris = dirname(__DIR__) . '/uploads/payment-methods/' . $namaFileQris;
    $mimeQris = null;

    if ($fileQrisValid && is_file($pathQris)) {
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mimeQris = $finfo->file($pathQris);
    }

    $qrisAktif = ($qris['aktif'] ?? false) === true
        && ($qris['dummy'] ?? false) !== true
        && trim((string) ($qris['nama_toko'] ?? '')) !== ''
        && $fileQrisValid
        && in_array($mimeQris, ['image/jpeg', 'image/png', 'image/webp'], true);
    $ewallet = $konfigurasi['ewallet'] ?? [];
    $tujuanEwallet = [];
    foreach ($ewallet['tujuan'] ?? [] as $tujuan) {
        $penyedia = trim((string) ($tujuan['penyedia'] ?? ''));
        $namaPemilik = trim((string) ($tujuan['nama_pemilik'] ?? ''));
        $nomorTujuan = trim((string) ($tujuan['nomor_tujuan'] ?? ''));
        $dummy = ($tujuan['dummy'] ?? false) === true;
        $dataLengkap = $penyedia !== ''
            && $namaPemilik !== ''
            && $nomorTujuan !== '';

        if (!$dataLengkap) {
            continue;
        }

        $tujuanEwallet[] = [
            'penyedia' => $penyedia,
            'nama_pemilik' => $namaPemilik,
            'nomor_tujuan' => $nomorTujuan,
            'aktif' => ($ewallet['aktif'] ?? false) === true && !$dummy,
            'dummy' => $dummy || ($ewallet['aktif'] ?? false) !== true
        ];
    }

    $transfer = $konfigurasi['transfer'] ?? [];
    $rekeningTransfer = [];
    foreach ($transfer['rekening'] ?? [] as $rekening) {
        $bank = strtoupper(trim((string) ($rekening['bank'] ?? '')));
        $nomorRekening = trim((string) ($rekening['nomor_rekening'] ?? ''));
        $namaPemilik = trim((string) ($rekening['nama_pemilik'] ?? ''));

        if ($bank === '' || $nomorRekening === '' || $namaPemilik === '') {
            continue;
        }

        $rekeningTransfer[] = [
            'provider' => $bank,
            'bank' => $bank,
            'nomor_rekening' => $nomorRekening,
            'nama_pemilik' => $namaPemilik,
            'dummy' => ($rekening['dummy'] ?? false) === true
        ];
    }

    return [
        'transfer' => [
            'tersedia' => ($transfer['tersedia'] ?? false) === true
                && count($rekeningTransfer) > 0,
            'rekening' => $rekeningTransfer
        ],
        'qris' => [
            'tersedia' => ($qris['tersedia'] ?? false) === true,
            'aktif' => $qrisAktif,
            'nama_toko' => trim((string) ($qris['nama_toko'] ?? '')),
            'file' => $qrisAktif ? $namaFileQris : '',
            'dummy' => !$qrisAktif,
            'alasan' => $qrisAktif
                ? ''
                : 'Gambar ini hanya placeholder dan bukan kode pembayaran.'
        ],
        'ewallet' => [
            'tersedia' => ($ewallet['tersedia'] ?? false) === true,
            'aktif' => count($tujuanEwallet) > 0
                && count(array_filter($tujuanEwallet, static function ($tujuan) {
                    return $tujuan['aktif'];
                })) === count($tujuanEwallet),
            'tujuan' => $tujuanEwallet,
            'alasan' => count($tujuanEwallet) > 0
                ? 'Informasi tujuan ini hanya contoh dan bukan untuk transaksi sungguhan.'
                : 'Belum ada tujuan E-Wallet yang dikonfigurasi.'
        ]
    ];
}

function pembayaran_metode_tersedia($metode, ?array $konfigurasi = null)
{
    $konfigurasi = $konfigurasi ?? konfigurasi_pembayaran();

    if (!isset($konfigurasi[$metode])) {
        return false;
    }

    if (array_key_exists('tersedia', $konfigurasi[$metode])) {
        return $konfigurasi[$metode]['tersedia'] === true;
    }

    return ($konfigurasi[$metode]['aktif'] ?? false) === true;
}

function path_bukti_pembayaran_aman($lokasi)
{
    $lokasi = str_replace('\\', '/', (string) $lokasi);
    $awalan = 'uploads/payment-proofs/';

    if (strpos($lokasi, $awalan) !== 0) {
        return null;
    }

    $namaFile = substr($lokasi, strlen($awalan));

    if ($namaFile === '' || basename($namaFile) !== $namaFile) {
        return null;
    }

    $folder = realpath(dirname(__DIR__) . '/uploads/payment-proofs');
    $path = $folder
        ? realpath($folder . DIRECTORY_SEPARATOR . $namaFile)
        : false;

    if (!$path || !is_file($path) || dirname($path) !== $folder) {
        return null;
    }

    return $path;
}
