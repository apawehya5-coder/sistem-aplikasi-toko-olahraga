<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['pelanggan']);

kirim_json(
    false,
    'Konfirmasi QRIS tanpa bukti tidak diterima. Unggah bukti pembayaran melalui halaman konfirmasi pesanan.',
    null,
    410
);
