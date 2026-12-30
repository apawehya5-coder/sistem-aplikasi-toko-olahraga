<?php
require_once __DIR__ . '/../../includes/bootstrap.php';
require_once __DIR__ . '/../../includes/pembayaran.php';

function bind_param_dinamis($stmt, $types, &$params)
{
    $args = [$stmt, $types];

    foreach ($params as $key => &$value) {
        $args[] = &$value;
    }

    return call_user_func_array(
        'mysqli_stmt_bind_param',
        $args
    );
}

wajib_metode('POST');

$user = wajib_role($koneksi, ['pelanggan']);
$id_user = (int) $user['id_user'];

$input = ambil_input_json();

$id_alamat = filter_var(
    $input['id_alamat'] ?? null,
    FILTER_VALIDATE_INT
);

$metode = $input['metode_pembayaran'] ?? '';
$id_keranjang = $input['id_keranjang'] ?? [];

$metode_valid = ['transfer', 'ewallet', 'qris'];

if (
    !$id_alamat ||
    !in_array($metode, $metode_valid, true)
) {
    kirim_json(false, 'Alamat atau metode pembayaran tidak valid.', null, 422);
}

try {
    $konfigurasi_pembayaran = konfigurasi_pembayaran();
} catch (Throwable $error) {
    error_log($error->getMessage());
    kirim_json(false, 'Konfigurasi pembayaran gagal diperiksa.', null, 500);
}

if (!pembayaran_metode_tersedia($metode, $konfigurasi_pembayaran)) {
    kirim_json(
        false,
        'Metode pembayaran ini belum dikonfigurasi oleh pemilik toko. Pilih metode lain.',
        null,
        422
    );
}

$penyedia_pembayaran = null;

if ($metode === 'transfer') {
    $rekening_transfer = $konfigurasi_pembayaran['transfer']['rekening'] ?? [];
    $pilihan_bank = trim((string) ($input['penyedia_pembayaran'] ?? ''));

    if ($pilihan_bank === '' && count($rekening_transfer) === 1) {
        $pilihan_bank = $rekening_transfer[0]['provider'] ?? '';
    }

    $daftar_bank = array_column($rekening_transfer, 'provider');
    if ($pilihan_bank === '' || !in_array($pilihan_bank, $daftar_bank, true)) {
        kirim_json(false, 'Rekening tujuan tidak valid.', null, 422);
    }

    $penyedia_pembayaran = $pilihan_bank;
} elseif ($metode === 'qris') {
    $penyedia_pembayaran = 'QRIS';
} elseif ($metode === 'ewallet') {
    $pilihan_penyedia = trim((string) ($input['penyedia_pembayaran'] ?? ''));
    $daftar_penyedia = array_column(
        $konfigurasi_pembayaran['ewallet']['tujuan'] ?? [],
        'penyedia'
    );

    if (
        $pilihan_penyedia === '' ||
        !in_array($pilihan_penyedia, $daftar_penyedia, true)
    ) {
        kirim_json(false, 'Penyedia E-Wallet tidak valid.', null, 422);
    }

    $penyedia_pembayaran = $pilihan_penyedia;
}

if (
    !is_array($id_keranjang) ||
    count($id_keranjang) === 0 ||
    count($id_keranjang) > 100
) {
    kirim_json(false, 'Pilih minimal satu produk untuk checkout.', null, 422);
}

$ids = [];

foreach ($id_keranjang as $id) {
    $id = filter_var($id, FILTER_VALIDATE_INT);

    if (!$id || $id <= 0) {
        kirim_json(false, 'Daftar produk checkout tidak valid.', null, 422);
    }

    $ids[] = (int) $id;
}

$ids = array_values(array_unique($ids));

if (count($ids) !== count($id_keranjang)) {
    kirim_json(false, 'Terdapat ID produk checkout yang duplikat.', null, 422);
}

try {
    mysqli_begin_transaction($koneksi);

    // 1. Ambil data pelanggan.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_pelanggan
         FROM pelanggan
         WHERE id_user = ?
         LIMIT 1"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_user);
    mysqli_stmt_execute($stmt);

    $pelanggan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$pelanggan) {
        throw new Exception('Data pelanggan tidak ditemukan.');
    }

    $id_pelanggan = (int) $pelanggan['id_pelanggan'];

    // 2. Validasi alamat pelanggan.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            id_alamat,
            nama_penerima,
            no_telp,
            alamat_lengkap,
            kota,
            provinsi,
            kode_pos
         FROM alamat_pengiriman
         WHERE id_alamat = ?
           AND id_pelanggan = ?
         LIMIT 1"
    );

    mysqli_stmt_bind_param($stmt, 'ii', $id_alamat, $id_pelanggan);
    mysqli_stmt_execute($stmt);

    $alamat = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$alamat) {
        throw new Exception('Alamat pengiriman tidak ditemukan.');
    }

    // 3. Ambil hanya item keranjang yang dipilih.
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $types = 'i' . str_repeat('i', count($ids));

    $sql = "
        SELECT
            kr.id_keranjang,
            kr.id_produk,
            kr.id_varian,
            kr.jumlah,
            p.nama_produk,
            p.harga_jual,
            p.promo,
            p.id_kategori,
            p.status AS status_produk,
            vp.label_varian,
            vp.stok AS stok_varian,

            COALESCE((
                SELECT MAX(pm.diskon)
                FROM promo pm
                WHERE pm.status = 'aktif'
                  AND CURDATE() BETWEEN pm.tanggal_mulai
                                    AND pm.tanggal_selesai
                  AND pm.berlaku_untuk IN ('online', 'keduanya')
                  AND (
                      pm.target_tipe = 'semua'
                      OR (
                          pm.target_tipe = 'produk'
                          AND (
                              pm.target_id = p.id_produk
                              OR EXISTS (
                                  SELECT 1
                                  FROM promo_produk pp
                                  WHERE pp.id_promo = pm.id_promo
                                    AND pp.id_produk = p.id_produk
                              )
                          )
                      )
                      OR (
                          pm.target_tipe = 'kategori'
                          AND pm.target_id = p.id_kategori
                      )
                  )
            ), 0) AS diskon_kampanye

        FROM keranjang kr
        INNER JOIN produk p ON p.id_produk = kr.id_produk
        INNER JOIN varian_produk vp ON vp.id_varian = kr.id_varian
        WHERE kr.id_user = ?
          AND kr.id_keranjang IN ($placeholders)
        FOR UPDATE
    ";

    $stmt = mysqli_prepare($koneksi, $sql);

    if (!$stmt) {
        throw new Exception('Gagal memeriksa item keranjang.');
    }

    $params = array_merge([$id_user], $ids);
    bind_param_dinamis($stmt, $types, $params);
    mysqli_stmt_execute($stmt);

    $result = mysqli_stmt_get_result($stmt);

    $items = [];
    $total = 0;

    while ($item = mysqli_fetch_assoc($result)) {
        $jumlah = (int) $item['jumlah'];
        $stok = (int) $item['stok_varian'];

        if ($item['status_produk'] !== 'ready') {
            throw new Exception(
                'Produk "' . $item['nama_produk'] . '" tidak tersedia.'
            );
        }

        if ($jumlah <= 0 || $stok < $jumlah) {
            throw new Exception(
                'Stok varian "' . $item['label_varian'] .
                '" untuk produk "' . $item['nama_produk'] .
                '" tidak mencukupi.'
            );
        }

        if ($item['label_varian'] === null) {
            throw new Exception('Varian produk tidak ditemukan.');
        }

        $hargaJual = (float) $item['harga_jual'];
        $hargaPromoProduk = (float) $item['promo'];
        $diskonKampanye = (float) $item['diskon_kampanye'];

        $hargaAkhir = $hargaJual;

        if ($hargaPromoProduk > 0 && $hargaPromoProduk < $hargaAkhir) {
            $hargaAkhir = $hargaPromoProduk;
        }

        if ($diskonKampanye > 0) {
            $hargaKampanye = $hargaJual * (1 - ($diskonKampanye / 100));

            if ($hargaKampanye < $hargaAkhir) {
                $hargaAkhir = $hargaKampanye;
            }
        }

        $item['harga_akhir'] = round($hargaAkhir, 2);
        $item['subtotal'] = round($hargaAkhir * $jumlah, 2);

        $total += $item['subtotal'];
        $items[] = $item;
    }

    mysqli_stmt_close($stmt);

    // Pastikan semua ID pilihan benar-benar milik pelanggan.
    if (count($items) !== count($ids)) {
        throw new Exception(
            'Ada produk pilihan yang tidak ditemukan di keranjang.'
        );
    }

    if (count($items) === 0) {
        throw new Exception('Tidak ada produk yang dipilih.');
    }

    // 4. Buat transaksi utama.
    $kode_transaksi = 'ORD-' . date('YmdHis') . '-' .
        strtoupper(bin2hex(random_bytes(2)));

    $jenis_transaksi = 'online';
    $tanggal = date('Y-m-d');
    $status_transaksi = 'belum dibayar';

    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO transaksi (
            kode_transaksi,
            id_pelanggan,
            id_alamat,
            jenis_transaksi,
            tanggal,
            status_transaksi,
            total,
            nama_penerima,
            telepon_penerima,
            alamat_pengiriman,
            kota_pengiriman,
            provinsi_pengiriman,
            kode_pos_pengiriman
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    mysqli_stmt_bind_param(
        $stmt,
        'siisssdssssss',
        $kode_transaksi,
        $id_pelanggan,
        $id_alamat,
        $jenis_transaksi,
        $tanggal,
        $status_transaksi,
        $total,
        $alamat['nama_penerima'],
        $alamat['no_telp'],
        $alamat['alamat_lengkap'],
        $alamat['kota'],
        $alamat['provinsi'],
        $alamat['kode_pos']
    );

    mysqli_stmt_execute($stmt);
    $id_transaksi = mysqli_insert_id($koneksi);
    mysqli_stmt_close($stmt);

    // 5. Simpan detail transaksi beserta snapshot varian.
    $stmtDetail = mysqli_prepare(
        $koneksi,
        "INSERT INTO detail_transaksi (
            id_transaksi,
            id_produk,
            id_varian,
            varian_snapshot,
            jumlah,
            harga_satuan,
            subtotal
        ) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    if (!$stmtDetail) {
        throw new Exception('Gagal menyiapkan detail transaksi.');
    }

    $stmtStok = mysqli_prepare(
        $koneksi,
        "UPDATE varian_produk
         SET stok = stok - ?
         WHERE id_varian = ?
           AND stok >= ?
           AND status = 'aktif'"
    );

    if (!$stmtStok) {
        throw new Exception('Gagal menyiapkan pembaruan stok varian.');
    }

    $stmtSinkronStok = mysqli_prepare(
        $koneksi,
        "UPDATE produk
         SET stok = (
             SELECT COALESCE(SUM(stok), 0)
             FROM varian_produk
             WHERE id_produk = ?
         )
         WHERE id_produk = ?"
    );

    if (!$stmtSinkronStok) {
        throw new Exception('Gagal menyiapkan sinkronisasi stok produk.');
    }

    foreach ($items as $item) {
        $id_produk_item = (int) $item['id_produk'];
        $id_varian_item = (int) $item['id_varian'];
        $label_varian = $item['label_varian'];
        $jumlah_item = (int) $item['jumlah'];
        $harga = (float) $item['harga_akhir'];
        $subtotal_item = (float) $item['subtotal'];

        mysqli_stmt_bind_param(
            $stmtDetail,
            'iiisidd',
            $id_transaksi,
            $id_produk_item,
            $id_varian_item,
            $label_varian,
            $jumlah_item,
            $harga,
            $subtotal_item
        );

        mysqli_stmt_execute($stmtDetail);

        mysqli_stmt_bind_param(
            $stmtStok,
            'iii',
            $jumlah_item,
            $id_varian_item,
            $jumlah_item
        );

        mysqli_stmt_execute($stmtStok);

        if (mysqli_stmt_affected_rows($stmtStok) !== 1) {
            throw new Exception('Stok varian berubah. Silakan ulangi checkout.');
        }

        mysqli_stmt_bind_param(
            $stmtSinkronStok,
            'ii',
            $id_produk_item,
            $id_produk_item
        );

        mysqli_stmt_execute($stmtSinkronStok);
    }

    mysqli_stmt_close($stmtDetail);
    mysqli_stmt_close($stmtStok);
    mysqli_stmt_close($stmtSinkronStok);

    // 6. Simpan pembayaran.
    $status_pembayaran = 'pending';

    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO pembayaran (
            id_transaksi,
            metode,
            penyedia_pembayaran,
            jumlah_bayar,
            status_pembayaran
        ) VALUES (?, ?, ?, ?, ?)"
    );

    mysqli_stmt_bind_param(
        $stmt,
        'issds',
        $id_transaksi,
        $metode,
        $penyedia_pembayaran,
        $total,
        $status_pembayaran
    );

    mysqli_stmt_execute($stmt);
    mysqli_stmt_close($stmt);

    // 7. Hapus hanya item yang berhasil dibeli.
    $sqlHapus = "
        DELETE FROM keranjang
        WHERE id_user = ?
          AND id_keranjang IN ($placeholders)
    ";

    $stmt = mysqli_prepare($koneksi, $sqlHapus);
    bind_param_dinamis($stmt, $types, $params);
    mysqli_stmt_execute($stmt);

    if (mysqli_stmt_affected_rows($stmt) !== count($ids)) {
        throw new Exception('Gagal memperbarui isi keranjang.');
    }

    mysqli_stmt_close($stmt);

    // 8. Buat notifikasi pesanan untuk pelanggan.
$judul_notifikasi = 'Pesanan berhasil dibuat';
$pesan_notifikasi = 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.';
$tipe_notifikasi = 'pesanan';

$stmtNotifikasi = mysqli_prepare($koneksi, "
    INSERT INTO notifikasi (
        id_user,
        id_transaksi,
        judul,
        pesan,
        tipe
    ) VALUES (?, ?, ?, ?, ?)
");

if (!$stmtNotifikasi) {
    throw new Exception('Gagal menyiapkan notifikasi pesanan.');
}

mysqli_stmt_bind_param(
    $stmtNotifikasi,
    'iisss',
    $id_user,
    $id_transaksi,
    $judul_notifikasi,
    $pesan_notifikasi,
    $tipe_notifikasi
);

if (!mysqli_stmt_execute($stmtNotifikasi)) {
    mysqli_stmt_close($stmtNotifikasi);
    throw new Exception('Gagal menyimpan notifikasi pesanan.');
}

mysqli_stmt_close($stmtNotifikasi);

    mysqli_commit($koneksi);

    kirim_json(true, 'Pesanan berhasil dibuat.', [
        'id_transaksi' => $id_transaksi,
        'kode_transaksi' => $kode_transaksi,
        'total' => $total,
        'status' => $status_transaksi
    ]);

} catch (Throwable $error) {
    mysqli_rollback($koneksi);

    kirim_json(
        false,
        $error->getMessage(),
        null,
        400
    );
}
