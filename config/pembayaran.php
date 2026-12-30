<?php
// Ganti nilai dummy hanya dengan data toko yang resmi sebelum menerima pembayaran sungguhan.
return [
    'transfer' => [
        'tersedia' => true,
        'rekening' => [
            [
                'bank' => 'BTN',
                'nomor_rekening' => '000000000000',
                'nama_pemilik' => 'OLAHRAGA',
                'dummy' => true
            ]
        ]
    ],
    'qris' => [
        'tersedia' => true,
        'aktif' => true,
        'nama_toko' => 'OLAHRAGA',
        'file' => 'qr-bca-8888-698317d716f00.png',
        'dummy' => false
    ],
    'ewallet' => [
        'tersedia' => true,
        'aktif' => false,
        'tujuan' => [
            [
                'penyedia' => 'DANA',
                'nama_pemilik' => 'OLAHRAGA',
                'nomor_tujuan' => '0000000000',
                'dummy' => true
            ],
            [
                'penyedia' => 'GoPay',
                'nama_pemilik' => 'OLAHRAGA',
                'nomor_tujuan' => '0000000000',
                'dummy' => true
            ]
        ]
    ]
];
