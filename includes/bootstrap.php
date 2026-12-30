<?php
/**
 * Satu pintu untuk memuat semua fondasi. Urutannya penting:
 * response.php lebih dulu agar error koneksi pun keluar sebagai JSON.
 */
require_once __DIR__ . '/response.php';
require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/koneksi.php';
require_once __DIR__ . '/roles.php';
require_once __DIR__ . '/auth.php';
