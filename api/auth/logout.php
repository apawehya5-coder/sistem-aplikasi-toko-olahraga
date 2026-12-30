<?php
/** POST: mengakhiri session. */
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
ambil_input_json(); // hanya untuk memastikan permintaan berasal dari fetch() JSON
hapus_session();

kirim_json(true, 'Logout berhasil.');
