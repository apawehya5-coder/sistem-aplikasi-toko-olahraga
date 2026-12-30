<?php

function rentang_laporan_keuangan($periodeInput, $tanggalInput)
{
    if (!is_string($periodeInput) || !is_string($tanggalInput)) {
        kirim_json(false, 'Filter laporan tidak valid.', null, 422);
    }

    $periode = trim($periodeInput);
    $tanggal = trim($tanggalInput);
    $tanggalObj = DateTime::createFromFormat('!Y-m-d', $tanggal);

    if (!$tanggalObj || $tanggalObj->format('Y-m-d') !== $tanggal) {
        kirim_json(false, 'Format tanggal tidak valid.', null, 400);
    }

    switch ($periode) {
        case 'harian':
            $mulai = clone $tanggalObj;
            $akhir = clone $tanggalObj;
            break;

        case 'mingguan':
            $mulai = clone $tanggalObj;
            $mulai->modify('monday this week');
            $akhir = clone $mulai;
            $akhir->modify('sunday this week');
            break;

        case 'bulanan':
            $mulai = new DateTime($tanggalObj->format('Y-m-01'));
            $akhir = clone $mulai;
            $akhir->modify('last day of this month');
            break;

        default:
            kirim_json(false, 'Periode laporan tidak valid.', null, 400);
    }

    return [
        'periode' => $periode,
        'tanggal_mulai' => $mulai->format('Y-m-d'),
        'tanggal_akhir' => $akhir->format('Y-m-d')
    ];
}

function hitung_rekap_keuangan($koneksi, $periode, $tanggalMulai, $tanggalAkhir)
{
    $fromPembayaranTerverifikasi = "
        FROM transaksi t
        INNER JOIN (
            SELECT id_transaksi, MAX(id_pembayaran) AS id_pembayaran
            FROM pembayaran
            GROUP BY id_transaksi
        ) pembayaran_terbaru
            ON pembayaran_terbaru.id_transaksi = t.id_transaksi
        INNER JOIN pembayaran p
            ON p.id_pembayaran = pembayaran_terbaru.id_pembayaran
        INNER JOIN (
            SELECT id_pembayaran, MAX(id_rekonsiliasi) AS id_rekonsiliasi
            FROM rekonsiliasi_keuangan
            GROUP BY id_pembayaran
        ) rekonsiliasi_terbaru
            ON rekonsiliasi_terbaru.id_pembayaran = p.id_pembayaran
        INNER JOIN rekonsiliasi_keuangan rk
            ON rk.id_rekonsiliasi = rekonsiliasi_terbaru.id_rekonsiliasi
        WHERE t.status_transaksi IN (
            'transaksi berhasil',
            'diproses',
            'dikirim',
            'selesai'
        )
          AND p.status_pembayaran = 'lunas'
          AND p.status_verifikasi = 'disetujui'
          AND rk.status_pemeriksaan = 'sesuai'
          AND rk.nominal_transaksi = t.total
          AND rk.nominal_pembayaran = p.jumlah_bayar
          AND p.jumlah_bayar = t.total
    ";

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            COALESCE(SUM(t.total), 0) AS total,
            COALESCE(SUM(CASE WHEN t.jenis_transaksi = 'online' THEN t.total ELSE 0 END), 0)
                AS online,
            COALESCE(SUM(CASE WHEN t.jenis_transaksi = 'toko' THEN t.total ELSE 0 END), 0)
                AS offline,
            COUNT(*) AS jumlah_transaksi
         $fromPembayaranTerverifikasi
           AND t.tanggal BETWEEN ? AND ?"
    );
    mysqli_stmt_bind_param($stmt, 'ss', $tanggalMulai, $tanggalAkhir);
    mysqli_stmt_execute($stmt);
    $omzet = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            COALESCE(SUM(p.jumlah_bayar), 0) AS total,
            COALESCE(SUM(CASE WHEN t.jenis_transaksi = 'online' THEN p.jumlah_bayar ELSE 0 END), 0)
                AS online,
            COALESCE(SUM(CASE WHEN t.jenis_transaksi = 'toko' THEN p.jumlah_bayar ELSE 0 END), 0)
                AS offline,
            COUNT(*) AS jumlah_pembayaran
         $fromPembayaranTerverifikasi
           AND p.tanggal_bayar BETWEEN ? AND ?"
    );
    mysqli_stmt_bind_param($stmt, 'ss', $tanggalMulai, $tanggalAkhir);
    mysqli_stmt_execute($stmt);
    $penerimaanPenjualan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            COALESCE(SUM(CASE WHEN kategori_pemasukan = 'pendapatan lain' THEN jumlah ELSE 0 END), 0)
                AS pendapatan_lain,
            COALESCE(SUM(CASE WHEN kategori_pemasukan = 'laba' THEN jumlah ELSE 0 END), 0)
                AS legacy_laba,
            COALESCE(SUM(CASE WHEN kategori_pemasukan = 'penjualan stok barang' THEN jumlah ELSE 0 END), 0)
                AS legacy_penjualan,
            COALESCE(SUM(
                CASE
                    WHEN kategori_pemasukan IN ('laba', 'penjualan stok barang')
                    THEN jumlah
                    ELSE 0
                END
            ), 0) AS legacy_total
         FROM pemasukan
         WHERE tanggal BETWEEN ? AND ?"
    );
    mysqli_stmt_bind_param($stmt, 'ss', $tanggalMulai, $tanggalAkhir);
    mysqli_stmt_execute($stmt);
    $pemasukan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            kategori_pengeluaran AS kategori,
            COALESCE(SUM(jumlah), 0) AS jumlah
         FROM pengeluaran
         WHERE tanggal BETWEEN ? AND ?
         GROUP BY kategori_pengeluaran
         ORDER BY kategori_pengeluaran"
    );
    mysqli_stmt_bind_param($stmt, 'ss', $tanggalMulai, $tanggalAkhir);
    mysqli_stmt_execute($stmt);
    $hasilPengeluaran = mysqli_stmt_get_result($stmt);
    $daftarPengeluaran = [];

    while ($row = mysqli_fetch_assoc($hasilPengeluaran)) {
        $daftarPengeluaran[] = $row;
    }

    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT COALESCE(SUM(jumlah), 0) AS total
         FROM pengeluaran
         WHERE tanggal BETWEEN ? AND ?"
    );
    mysqli_stmt_bind_param($stmt, 'ss', $tanggalMulai, $tanggalAkhir);
    mysqli_stmt_execute($stmt);
    $totalPengeluaran = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT COALESCE(SUM(jumlah), 0) AS total
         FROM pengembalian_dana
         WHERE status = 'selesai'
           AND tanggal BETWEEN ? AND ?"
    );
    mysqli_stmt_bind_param($stmt, 'ss', $tanggalMulai, $tanggalAkhir);
    mysqli_stmt_execute($stmt);
    $refund = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            CAST(
                CAST(? AS DECIMAL(30,2)) + CAST(? AS DECIMAL(30,2))
                AS DECIMAL(30,2)
            ) AS total_masuk,
            CAST(
                CAST(? AS DECIMAL(30,2)) + CAST(? AS DECIMAL(30,2))
                AS DECIMAL(30,2)
            ) AS total_keluar,
            CAST(
                CAST(? AS DECIMAL(30,2)) + CAST(? AS DECIMAL(30,2))
                - CAST(? AS DECIMAL(30,2)) - CAST(? AS DECIMAL(30,2))
                AS DECIMAL(30,2)
            ) AS bersih"
    );
    mysqli_stmt_bind_param(
        $stmt,
        'ssssssss',
        $penerimaanPenjualan['total'],
        $pemasukan['pendapatan_lain'],
        $totalPengeluaran['total'],
        $refund['total'],
        $penerimaanPenjualan['total'],
        $pemasukan['pendapatan_lain'],
        $totalPengeluaran['total'],
        $refund['total']
    );
    mysqli_stmt_execute($stmt);
    $arusKas = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    return [
        'periode' => $periode,
        'tanggal_mulai' => $tanggalMulai,
        'tanggal_akhir' => $tanggalAkhir,
        'penjualan' => [
            'online' => $omzet['online'],
            'offline' => $omzet['offline'],
            'total' => $omzet['total'],
            'jumlah_transaksi' => (int) $omzet['jumlah_transaksi']
        ],
        'penerimaan_penjualan' => [
            'online' => $penerimaanPenjualan['online'],
            'offline' => $penerimaanPenjualan['offline'],
            'total' => $penerimaanPenjualan['total'],
            'jumlah_pembayaran' => (int) $penerimaanPenjualan['jumlah_pembayaran']
        ],
        'pendapatan_lain' => $pemasukan['pendapatan_lain'],
        'legacy_pemasukan_dikecualikan' => [
            'daftar' => [
                [
                    'kategori' => 'laba',
                    'jumlah' => $pemasukan['legacy_laba']
                ],
                [
                    'kategori' => 'penjualan stok barang',
                    'jumlah' => $pemasukan['legacy_penjualan']
                ]
            ],
            'total' => $pemasukan['legacy_total']
        ],
        'pengeluaran' => [
            'daftar' => $daftarPengeluaran,
            'total' => $totalPengeluaran['total']
        ],
        'refund_selesai' => $refund['total'],
        'arus_kas' => [
            'total_masuk' => $arusKas['total_masuk'],
            'total_keluar' => $arusKas['total_keluar'],
            'bersih_periode' => $arusKas['bersih']
        ],
        'laba' => [
            'tersedia' => false,
            'alasan' => 'Harga pokok atau biaya barang belum tercatat di database.'
        ]
    ];
}
