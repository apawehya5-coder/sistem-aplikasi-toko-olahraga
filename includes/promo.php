<?php

function validasi_data_promo($koneksi, $data)
{
    $nama = $data['nama_promo'] ?? null;
    $deskripsi = $data['deskripsi_promo'] ?? '';
    $targetTipe = $data['target_tipe'] ?? null;
    $diskonInput = $data['diskon'] ?? null;
    $tanggalMulai = $data['tanggal_mulai'] ?? null;
    $tanggalSelesai = $data['tanggal_selesai'] ?? null;

    if (!is_string($nama) || trim($nama) === '' || promo_panjang_teks(trim($nama)) > 150) {
        kirim_json(false, 'Nama promo wajib diisi dan maksimal 150 karakter.', null, 422);
    }

    if (!is_string($deskripsi)) {
        kirim_json(false, 'Deskripsi promo tidak valid.', null, 422);
    }

    if (promo_panjang_teks($deskripsi) > 5000) {
        kirim_json(false, 'Deskripsi promo maksimal 5000 karakter.', null, 422);
    }

    if (!in_array($targetTipe, ['semua', 'kategori', 'produk'], true)) {
        kirim_json(false, 'Jenis promo tidak valid.', null, 422);
    }

    if (!is_numeric($diskonInput)) {
        kirim_json(false, 'Diskon harus lebih dari 0 dan maksimal 100%.', null, 422);
    }

    $diskon = (float) $diskonInput;
    if (!is_finite($diskon) || $diskon <= 0 || $diskon > 100) {
        kirim_json(false, 'Diskon harus lebih dari 0 dan maksimal 100%.', null, 422);
    }

    if (
        !is_string($tanggalMulai) ||
        !is_string($tanggalSelesai) ||
        !promo_tanggal_valid($tanggalMulai) ||
        !promo_tanggal_valid($tanggalSelesai)
    ) {
        kirim_json(false, 'Tanggal mulai dan selesai wajib diisi dengan format yang valid.', null, 422);
    }

    if ($tanggalSelesai < $tanggalMulai) {
        kirim_json(false, 'Tanggal selesai tidak boleh sebelum tanggal mulai.', null, 422);
    }

    $targetIds = [];
    if ($targetTipe === 'kategori') {
        $targetId = filter_var(
            $data['target_id'] ?? null,
            FILTER_VALIDATE_INT
        );
        if (!$targetId || $targetId <= 0) {
            kirim_json(false, 'Pilih kategori untuk promo ini.', null, 422);
        }
        $targetIds[] = $targetId;
    } elseif ($targetTipe === 'produk') {
        $nilaiTarget = $data['target_ids'] ?? ($data['target_id'] ?? null);
        if (!is_array($nilaiTarget)) {
            $nilaiTarget = [$nilaiTarget];
        }

        foreach ($nilaiTarget as $id) {
            $idValid = is_scalar($id)
                ? filter_var($id, FILTER_VALIDATE_INT)
                : false;
            if (!$idValid || $idValid <= 0) {
                kirim_json(false, 'Pilih satu atau beberapa produk untuk promo ini.', null, 422);
            }
            $targetIds[] = $idValid;
        }

        $targetIds = array_values(array_unique($targetIds));
        if (count($targetIds) === 0) {
            kirim_json(false, 'Pilih satu atau beberapa produk untuk promo ini.', null, 422);
        }
    }

    if ($targetTipe === 'kategori' || $targetTipe === 'produk') {
        $tabel = $targetTipe === 'kategori' ? 'kategori' : 'produk';
        $kolom = $targetTipe === 'kategori' ? 'id_kategori' : 'id_produk';
        $stmt = mysqli_prepare(
            $koneksi,
            "SELECT `$kolom` FROM `$tabel` WHERE `$kolom` = ?"
        );

        if (!$stmt) {
            kirim_json(false, 'Gagal memvalidasi target promo.', null, 500);
        }

        foreach ($targetIds as $targetId) {
            mysqli_stmt_bind_param($stmt, 'i', $targetId);
            mysqli_stmt_execute($stmt);
            $hasil = mysqli_stmt_get_result($stmt);
            if (mysqli_num_rows($hasil) === 0) {
                mysqli_stmt_close($stmt);
                kirim_json(false, 'Kategori atau produk promo tidak ditemukan.', null, 404);
            }
        }
        mysqli_stmt_close($stmt);
    }

    return [
        'nama_promo' => trim($nama),
        'deskripsi_promo' => trim($deskripsi) === '' ? null : trim($deskripsi),
        'target_tipe' => $targetTipe,
        'target_id' => $targetIds[0] ?? null,
        'target_ids' => $targetTipe === 'produk' ? $targetIds : [],
        'diskon' => $diskon,
        'berlaku_untuk' => 'keduanya',
        'tanggal_mulai' => $tanggalMulai,
        'tanggal_selesai' => $tanggalSelesai
    ];
}

function promo_tanggal_valid($tanggal)
{
    $format = DateTime::createFromFormat('!Y-m-d', $tanggal);
    return $format && $format->format('Y-m-d') === $tanggal;
}

function promo_panjang_teks($teks)
{
    return function_exists('mb_strlen')
        ? mb_strlen($teks, 'UTF-8')
        : strlen($teks);
}

function simpan_target_produk_promo($koneksi, $idPromo, $targetTipe, $targetIds)
{
    $hapus = mysqli_prepare(
        $koneksi,
        "DELETE FROM promo_produk WHERE id_promo = ?"
    );
    if (!$hapus) {
        throw new RuntimeException('Gagal menyiapkan perubahan target produk promo.');
    }

    mysqli_stmt_bind_param($hapus, 'i', $idPromo);
    if (!mysqli_stmt_execute($hapus)) {
        mysqli_stmt_close($hapus);
        throw new RuntimeException('Gagal menghapus target produk promo lama.');
    }
    mysqli_stmt_close($hapus);

    if ($targetTipe !== 'produk') {
        return;
    }

    $stmt = mysqli_prepare(
        $koneksi,
        "INSERT INTO promo_produk (id_promo, id_produk) VALUES (?, ?)"
    );
    if (!$stmt) {
        throw new RuntimeException('Gagal menyiapkan target produk promo.');
    }

    foreach ($targetIds as $idProduk) {
        mysqli_stmt_bind_param($stmt, 'ii', $idPromo, $idProduk);
        if (!mysqli_stmt_execute($stmt)) {
            mysqli_stmt_close($stmt);
            throw new RuntimeException('Gagal menyimpan target produk promo.');
        }
    }

    mysqli_stmt_close($stmt);
}
