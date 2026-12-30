<?php
/** GET: endpoint contoh KHUSUS admin, untuk menguji pemeriksaan role. */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_role($koneksi, ['admin']);

kirim_json(true, 'Akses admin diterima.', ['username' => $user['username']]);
