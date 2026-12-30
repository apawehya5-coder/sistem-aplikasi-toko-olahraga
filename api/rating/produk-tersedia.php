    <?php
    /**
     * GET: Mengambil produk yang sudah selesai dibeli
     * dan belum pernah diberi rating oleh pelanggan.
     */
    require_once __DIR__ . '/../../includes/bootstrap.php';

    wajib_metode('GET');

    $user = wajib_role($koneksi, ['pelanggan']);

    $id_user = (int) $user['id_user'];

    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT
            dt.id_detail,
            dt.id_produk,
            p.nama_produk,
            p.gambar,
            dt.harga_satuan,
            t.kode_transaksi,
            t.tanggal
        FROM transaksi t
        INNER JOIN pelanggan pl
            ON t.id_pelanggan = pl.id_pelanggan
        INNER JOIN detail_transaksi dt
            ON t.id_transaksi = dt.id_transaksi
        INNER JOIN produk p
            ON dt.id_produk = p.id_produk
        LEFT JOIN ulasan_produk u
            ON u.id_detail = dt.id_detail
        WHERE pl.id_user = ?
        AND t.jenis_transaksi = 'online'
        AND t.status_transaksi = 'selesai'
        AND u.id_ulasan IS NULL
        ORDER BY t.tanggal DESC, dt.id_detail DESC"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_user);
    mysqli_stmt_execute($stmt);

    $result = mysqli_stmt_get_result($stmt);

    $items = [];

    while ($row = mysqli_fetch_assoc($result)) {
        $items[] = [
            'id_detail' => (int) $row['id_detail'],
            'id_produk' => (int) $row['id_produk'],
            'nama_produk' => $row['nama_produk'],
            'gambar' => $row['gambar'],
            'harga_satuan' => (float) $row['harga_satuan'],
            'kode_transaksi' => $row['kode_transaksi'],
            'tanggal' => $row['tanggal']
        ];
    }

    mysqli_stmt_close($stmt);

    kirim_json(true, 'Produk yang dapat dinilai berhasil diambil.', [
        'items' => $items
    ]);
