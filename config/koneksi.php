<?php
/**
 * Konfigurasi koneksi database
 * Sistem Toko Olahraga
 * Menggunakan MySQLi Procedural
 */

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

$db_host = "localhost";
$db_user = "root";
$db_pass = "";
$db_name = "db_penjualan";
$db_port = 3306;

try {
    $koneksi = mysqli_connect(
        $db_host,
        $db_user,
        $db_pass,
        $db_name,
        $db_port
    );

    mysqli_set_charset($koneksi, "utf8mb4");

} catch (mysqli_sql_exception $e) {
    error_log("Database connection error: " . $e->getMessage());

    http_response_code(500);
    die("Koneksi database gagal. Periksa konfigurasi database.");
}
