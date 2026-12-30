    <?php
    /**
     * POST: Admin Online memberikan tanggapan terhadap aduan.
     */
    require_once __DIR__ . '/../../includes/bootstrap.php';

    wajib_metode('POST');

    $user = wajib_role($koneksi, ['admin online']);
    $input = ambil_input_json();

    $id_aduan = (int) ($input['id_aduan'] ?? 0);
    $tanggapan = trim(ambil_teks($input, 'tanggapan_admin'));

    if ($id_aduan <= 0 || $tanggapan === '') {
        kirim_json(false, 'ID aduan dan tanggapan wajib diisi.', null, 400);
    }

    // Pastikan aduan tersedia dan belum dibalas.
    $stmt = mysqli_prepare(
        $koneksi,
        "SELECT id_aduan
        FROM aduan_pelanggan
        WHERE id_aduan = ? AND status = 'menunggu'
        LIMIT 1"
    );

    mysqli_stmt_bind_param($stmt, 'i', $id_aduan);
    mysqli_stmt_execute($stmt);

    $aduan = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$aduan) {
        kirim_json(false, 'Aduan tidak ditemukan atau sudah dibalas.', null, 404);
    }

    // Simpan tanggapan admin.
    $stmt = mysqli_prepare(
        $koneksi,
        "UPDATE aduan_pelanggan
        SET tanggapan_admin = ?,
            status = 'dibalas',
            tanggal_tanggapan = NOW()
        WHERE id_aduan = ? AND status = 'menunggu'"
    );

    mysqli_stmt_bind_param($stmt, 'si', $tanggapan, $id_aduan);

    $berhasil = mysqli_stmt_execute($stmt);
    $jumlah_diubah = mysqli_stmt_affected_rows($stmt);

    mysqli_stmt_close($stmt);

    if (!$berhasil || $jumlah_diubah !== 1) {
        kirim_json(false, 'Gagal menyimpan tanggapan.', null, 500);
    }

    kirim_json(true, 'Tanggapan berhasil dikirim.', [
        'id_aduan' => $id_aduan,
        'status' => 'dibalas'
    ]);
