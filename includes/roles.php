<?php
/**
 * Pemetaan role. KUNCI = nilai enum di database (jangan diubah ejaannya).
 * label   = tulisan yang tampil di frontend / desain
 * halaman = tujuan setelah login (relatif dari folder utama proyek)
 */

const DAFTAR_ROLE = [
    'admin'        => ['label' => 'Admin/Pemilik',  'halaman' => 'pages/admin/dasbor.html'],
    'admin online' => ['label' => 'Admin Online',   'halaman' => 'pages/admin-online/pesanan.html'],
    'kasir'        => ['label' => 'Kasir',          'halaman' => 'pages/kasir/dashboard.html'],
    'Keuangan'     => ['label' => 'Pihak Keuangan', 'halaman' => 'pages/keuangan/laba-rugi.html'],
    'staff Gudang' => ['label' => 'Staff Gudang',   'halaman' => 'pages/gudang/stok-mutasi.html'],
    'pelanggan'    => ['label' => 'Pelanggan',      'halaman' => 'pages/pelanggan/beranda.html'],
];
