<?php
/**
 * Middleware autentikasi & hak akses.
 * Pakai di awal endpoint yang dilindungi:
 *   $user = wajib_login($koneksi);
 *   $user = wajib_role($koneksi, ['admin']);
 */

function hapus_session()
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires'  => time() - 3600,
            'path'     => $p['path'],
            'secure'   => $p['secure'],
            'httponly' => $p['httponly'],
            'samesite' => $p['samesite'],
        ]);
    }
    session_destroy();
}

// Data pengguna yang aman dikirim ke browser (tanpa password)
function data_publik($user)
{
    return [
        'id_user'    => (int) $user['id_user'],
        'nama'       => $user['nama'],
        'username'   => $user['username'],
        'email'      => $user['email'],
        'role'       => $user['role'],
        'role_label' => DAFTAR_ROLE[$user['role']]['label'],
        'redirect'   => DAFTAR_ROLE[$user['role']]['halaman'],
    ];
}

function wajib_login($koneksi)
{
    if (empty($_SESSION['id_user'])) {
        kirim_json(false, 'Anda belum login.', null, 401);
    }

    // Selalu cek ulang ke database: akun yang dinonaktifkan / diganti role langsung berlaku
    $stmt = mysqli_prepare($koneksi,
        'SELECT id_user, nama, username, email, role, status FROM users WHERE id_user = ?');
    mysqli_stmt_bind_param($stmt, 'i', $_SESSION['id_user']);
    mysqli_stmt_execute($stmt);
    $user = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$user || $user['status'] !== 'on' || !isset(DAFTAR_ROLE[$user['role']])) {
        hapus_session();
        kirim_json(false, 'Sesi tidak berlaku. Silakan login kembali.', null, 401);
    }
    return $user;
}

function wajib_role($koneksi, array $role_diizinkan)
{
    $user = wajib_login($koneksi);
    if (!in_array($user['role'], $role_diizinkan, true)) {
        kirim_json(false, 'Anda tidak memiliki hak akses.', null, 403);
    }
    return $user;
}
