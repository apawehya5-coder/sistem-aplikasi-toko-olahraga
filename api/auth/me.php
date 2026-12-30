<?php
/** GET: memeriksa siapa yang sedang login. */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('GET');
$user = wajib_login($koneksi);

kirim_json(true, 'Sesi aktif.', data_publik($user));
