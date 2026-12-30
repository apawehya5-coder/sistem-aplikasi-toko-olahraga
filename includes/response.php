<?php
/**
 * Format respons JSON yang sama untuk semua endpoint:
 * { "sukses": true|false, "pesan": "...", "data": {...}|null }
 */

// Pesan error PHP tidak boleh tercampur ke dalam JSON
ini_set('display_errors', '0');
ini_set('log_errors', '1');

function kirim_json($sukses, $pesan, $data = null, $kode_http = 200)
{
    http_response_code($kode_http);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(
        ['sukses' => $sukses, 'pesan' => $pesan, 'data' => $data],
        JSON_UNESCAPED_UNICODE
    );
    exit;
}

// Error tak terduga: detail dicatat di log Apache, pengguna hanya melihat pesan umum
set_exception_handler(function ($e) {
    error_log('[API] ' . $e);
    kirim_json(false, 'Terjadi kesalahan pada server. Pastikan MySQL aktif, lalu cek log Apache.', null, 500);
});

function wajib_metode($metode)
{
    if ($_SERVER['REQUEST_METHOD'] !== $metode) {
        header('Allow: ' . $metode);
        kirim_json(false, 'Metode tidak diizinkan. Gunakan ' . $metode . '.', null, 405);
    }
}

// Membaca body JSON dari fetch(). Wajib Content-Type JSON (form dari situs lain ditolak).
function ambil_input_json()
{
    $tipe = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($tipe, 'application/json') !== 0) {
        kirim_json(false, 'Content-Type harus application/json.', null, 415);
    }

    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        kirim_json(false, 'Format JSON tidak valid.', null, 400);
    }
    return $data;
}

// Ambil satu isian sebagai teks (selain teks dianggap kosong)
function ambil_teks($data, $kunci)
{
    return isset($data[$kunci]) && is_string($data[$kunci]) ? $data[$kunci] : '';
}
