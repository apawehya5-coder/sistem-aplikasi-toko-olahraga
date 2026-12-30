<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/pembayaran.php';

wajib_metode('GET');

try {
    $konfigurasi = konfigurasi_pembayaran();

    kirim_json(true, 'Konfigurasi metode pembayaran berhasil diambil.', [
        'metode' => [
            'transfer' => $konfigurasi['transfer'],
            'qris' => [
                'tersedia' => $konfigurasi['qris']['tersedia'],
                'aktif' => $konfigurasi['qris']['aktif'],
                'alasan' => $konfigurasi['qris']['alasan'],
                'nama_toko' => $konfigurasi['qris']['nama_toko'],
                'dummy' => $konfigurasi['qris']['dummy'],
                'gambar_url' => $konfigurasi['qris']['aktif']
                    ? '../../uploads/payment-methods/' .
                        rawurlencode($konfigurasi['qris']['file'])
                    : '../../uploads/payment-methods/qris-placeholder.svg'
            ],
            'ewallet' => $konfigurasi['ewallet']
        ]
    ]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    kirim_json(false, 'Konfigurasi pembayaran gagal dimuat.', null, 500);
}
