<?php
/**
 * Pengaturan session yang aman. Cukup di-require, session langsung aktif.
 */

const BATAS_DIAM_DETIK = 7200; // 2 jam tanpa aktivitas = harus login ulang

if (session_status() !== PHP_SESSION_ACTIVE) {
    ini_set('session.use_strict_mode', '1'); // tolak ID session buatan orang lain
    ini_set('session.use_only_cookies', '1');

    session_name('OLAHRAGA_SESSID');
    session_set_cookie_params([
        'lifetime' => 0,          // cookie hilang saat browser ditutup
        'path'     => '/',
        'httponly' => true,       // tidak bisa dibaca JavaScript
        'samesite' => 'Lax',      // membantu mencegah CSRF
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_start();

    if (isset($_SESSION['aktivitas_terakhir'])
        && time() - $_SESSION['aktivitas_terakhir'] > BATAS_DIAM_DETIK) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['aktivitas_terakhir'] = time();
}
