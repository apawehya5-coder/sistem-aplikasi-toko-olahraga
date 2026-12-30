<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

wajib_metode('POST');
wajib_role($koneksi, ['admin']);

// Ambil data dari FormData.
$id = trim($_POST['id_produk'] ?? '');
$id_kategori = trim($_POST['id_kategori'] ?? '');
$nama = trim($_POST['nama_produk'] ?? '');
$harga = trim($_POST['harga_jual'] ?? '');
$promo = trim($_POST['promo'] ?? '0');
$target_gender = trim($_POST['target_gender'] ?? 'unisex');
$jenis_olahraga = trim($_POST['jenis_olahraga'] ?? '');
$is_new = trim($_POST['is_new'] ?? '0');
$deskripsi = trim($_POST['deskripsi'] ?? '');
$varian_raw = trim($_POST['varian'] ?? '');

if ($jenis_olahraga === '') {
    $jenis_olahraga = null;
}
$sedang_edit = $id !== '';

if ($id_kategori === '' || $nama === '' || $harga === '') {
    kirim_json(false, 'Data produk wajib belum lengkap.', null, 422);
}
if (
    !ctype_digit($id_kategori) ||
    ($sedang_edit && (!ctype_digit($id) || (int)$id <= 0)) ||
    !is_numeric($harga) || !is_numeric($promo)
) {
    kirim_json(false, 'Format data tidak valid.', null, 422);
}
if (
    !in_array($target_gender, ['men', 'women', 'unisex'], true) ||
    !in_array($is_new, ['0', '1'], true) ||
    ($jenis_olahraga !== null && mb_strlen($jenis_olahraga) > 50)
) {
    kirim_json(false, 'Data gender, olahraga, atau status produk tidak valid.', null, 422);
}

$id_kategori = (int)$id_kategori;
$harga = (float)$harga;
$promo = (float)$promo;
$is_new = (int)$is_new;
if ($id_kategori <= 0 || $harga <= 0 || $promo < 0 || ($promo > 0 && $promo >= $harga)) {
    kirim_json(false, 'Harga, promo, atau kategori tidak valid.', null, 422);
}
$id = $sedang_edit ? (int)$id : 0;

// Validasi varian dan stok.
$daftar_varian = [];
$total_stok = 0;
if ($varian_raw === '') {
    kirim_json(false, 'Minimal satu varian harus diisi.', null, 422);
}
$baris_varian = preg_split('/\r\n|\r|\n/', $varian_raw);
$label_terpakai = [];
foreach ($baris_varian as $baris) {
    $baris = trim($baris);
    if ($baris === '') continue;
    $bagian = explode('|', $baris);
    if (count($bagian) !== 2) {
        kirim_json(false, 'Format varian salah. Gunakan format ukuran|stok.', null, 422);
    }
    $label = trim($bagian[0]);
    $stok_varian = trim($bagian[1]);
    if ($label === '' || mb_strlen($label) > 150 || !ctype_digit($stok_varian)) {
        kirim_json(false, 'Nama varian atau stok tidak valid.', null, 422);
    }
    $kunci = mb_strtolower($label);
    if (isset($label_terpakai[$kunci])) {
        kirim_json(false, 'Nama varian tidak boleh duplikat.', null, 422);
    }
    $label_terpakai[$kunci] = true;
    $stok_varian = (int)$stok_varian;
    $daftar_varian[] = ['label' => $label, 'stok' => $stok_varian];
    $total_stok += $stok_varian;
}
if (!$daftar_varian) {
    kirim_json(false, 'Minimal satu varian harus diisi.', null, 422);
}
$stok = $total_stok;

// Pastikan kategori tersedia.
$stmt = mysqli_prepare($koneksi, "SELECT id_kategori FROM kategori WHERE id_kategori = ?");
if (!$stmt) kirim_json(false, 'Gagal memeriksa kategori produk.', null, 500);
mysqli_stmt_bind_param($stmt, 'i', $id_kategori);
mysqli_stmt_execute($stmt);
$kategori = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);
if (!$kategori) kirim_json(false, 'Kategori tidak ditemukan.', null, 404);

$kelolaGaleri = array_key_exists('galeri_lama', $_POST);
$galeriLama = [];
$galeriBaruVarian = [];
if ($kelolaGaleri) {
    $galeriLama = json_decode($_POST['galeri_lama'], true);
    $galeriBaruVarian = json_decode($_POST['galeri_baru_varian'] ?? '[]', true);
    if (!is_array($galeriLama) || !is_array($galeriBaruVarian)) {
        kirim_json(false, 'Data pengelolaan galeri tidak valid.', null, 422);
    }
}

$siapkanFoto = static function ($tmp, $ukuran, $error) {
    if ($error !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Salah satu foto gagal diunggah.');
    }
    if ($ukuran > 2 * 1024 * 1024) {
        throw new InvalidArgumentException('Ukuran setiap foto maksimal 2 MB.');
    }
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    if (!$finfo) {
        throw new RuntimeException('Gagal memeriksa format foto.');
    }
    $mime = finfo_file($finfo, $tmp);
    finfo_close($finfo);
    $format = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($format[$mime]) || getimagesize($tmp) === false) {
        throw new InvalidArgumentException('Format foto harus JPG, PNG, atau WEBP.');
    }
    return [
        'tmp_name' => $tmp,
        'nama_baru' => bin2hex(random_bytes(16)) . '.' . $format[$mime]
    ];
};

// Ambil foto baru; foto yang sudah tersimpan dikelola secara terpisah.
$files = [];
$filesPengganti = [];
try {
    if (isset($_FILES['gambar']) && is_array($_FILES['gambar']['name'])) {
        foreach ($_FILES['gambar']['name'] as $index => $namaFile) {
            $error = $_FILES['gambar']['error'][$index];
            if ($error === UPLOAD_ERR_NO_FILE) continue;
            $files[] = $siapkanFoto(
                $_FILES['gambar']['tmp_name'][$index],
                $_FILES['gambar']['size'][$index],
                $error
            );
        }
    }
    if (isset($_FILES['gambar_ganti']) && is_array($_FILES['gambar_ganti']['name'])) {
        foreach ($_FILES['gambar_ganti']['name'] as $id_gambar => $namaFile) {
            $error = $_FILES['gambar_ganti']['error'][$id_gambar];
            if ($error === UPLOAD_ERR_NO_FILE) continue;
            if (!ctype_digit((string) $id_gambar)) {
                throw new InvalidArgumentException('Identitas foto pengganti tidak valid.');
            }
            $filesPengganti[(int) $id_gambar] = $siapkanFoto(
                $_FILES['gambar_ganti']['tmp_name'][$id_gambar],
                $_FILES['gambar_ganti']['size'][$id_gambar],
                $error
            );
        }
    }
} catch (InvalidArgumentException $e) {
    kirim_json(false, $e->getMessage(), null, 422);
} catch (RuntimeException $e) {
    error_log('Validasi foto produk gagal: ' . $e->getMessage());
    kirim_json(false, 'Foto gagal divalidasi.', null, 500);
}

if (count($files) > 4) {
    kirim_json(false, 'Maksimal 4 foto untuk setiap produk.', null, 422);
}
if ($kelolaGaleri && count($galeriBaruVarian) !== count($files)) {
    kirim_json(false, 'Pemetaan foto baru tidak sesuai dengan jumlah foto.', null, 422);
}
if ($filesPengganti && !$kelolaGaleri) {
    kirim_json(false, 'Data galeri untuk foto pengganti tidak ditemukan.', null, 422);
}

$labelVarianTersedia = [];
foreach ($daftar_varian as $varian) {
    $labelVarianTersedia[mb_strtolower($varian['label'])] = $varian['label'];
}
foreach ($galeriLama as $index => $foto) {
    if (
        !is_array($foto) ||
        !isset($foto['id_gambar']) ||
        filter_var($foto['id_gambar'], FILTER_VALIDATE_INT) === false ||
        !isset($foto['label_varian']) ||
        !is_string($foto['label_varian']) ||
        !array_key_exists('hapus', $foto) ||
        !is_bool($foto['hapus'])
    ) {
        kirim_json(false, 'Data foto galeri tidak valid.', null, 422);
    }
    $foto['id_gambar'] = (int) $foto['id_gambar'];
    $label = trim($foto['label_varian']);
    if ($foto['id_gambar'] < 0 || mb_strlen($label) > 150) {
        kirim_json(false, 'Data foto galeri tidak valid.', null, 422);
    }
    $galeriLama[$index] = $foto;
    if ($label !== '' && !isset($labelVarianTersedia[mb_strtolower($label)])) {
        kirim_json(false, 'Setiap foto harus dikaitkan dengan varian produk yang tersedia.', null, 422);
    }
}
foreach ($galeriBaruVarian as $label) {
    if (!is_string($label) || mb_strlen(trim($label)) > 150) {
        kirim_json(false, 'Pemetaan foto baru tidak valid.', null, 422);
    }
    $label = trim($label);
    if ($label !== '' && !isset($labelVarianTersedia[mb_strtolower($label)])) {
        kirim_json(false, 'Setiap foto baru harus dikaitkan dengan varian produk yang tersedia.', null, 422);
    }
}

$folder = __DIR__ . '/../../uploads/products/';
if (($files || $filesPengganti) && !is_dir($folder) && !mkdir($folder, 0755, true)) {
    kirim_json(false, 'Folder gambar gagal dibuat.', null, 500);
}
$paths_baru = [];
$gambar_lama = [];
$id_baru = $id;
$gambar_utama = null;
$gambar_utama_lama = null;
$transaksiSelesai = false;
$jumlahGambar = 0;

mysqli_begin_transaction($koneksi);
try {
    if ($sedang_edit) {
        $stmt = mysqli_prepare($koneksi, "SELECT gambar FROM produk WHERE id_produk = ? FOR UPDATE");
        if (!$stmt) throw new Exception('Gagal memeriksa produk.');
        mysqli_stmt_bind_param($stmt, 'i', $id);
        mysqli_stmt_execute($stmt);
        $produk_lama = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
        mysqli_stmt_close($stmt);
        if (!$produk_lama) throw new Exception('Produk tidak ditemukan.');
        $gambar_utama = $produk_lama['gambar'];
        $gambar_utama_lama = $produk_lama['gambar'];

        if ($files && !$kelolaGaleri) {
            $stmt = mysqli_prepare($koneksi, "SELECT nama_gambar FROM gambar_produk WHERE id_produk = ?");
            if (!$stmt) throw new Exception('Gagal mengambil galeri lama.');
            mysqli_stmt_bind_param($stmt, 'i', $id);
            mysqli_stmt_execute($stmt);
            $result = mysqli_stmt_get_result($stmt);
            while ($row = mysqli_fetch_assoc($result)) $gambar_lama[] = $row['nama_gambar'];
            mysqli_stmt_close($stmt);
            if (!empty($gambar_utama)) $gambar_lama[] = $gambar_utama;

            $gambar_utama = $files[0]['nama_baru'];
            $stmt = mysqli_prepare($koneksi, "UPDATE produk SET id_kategori=?, target_gender=?, jenis_olahraga=?, is_new=?, nama_produk=?, harga_jual=?, promo=?, stok=?, deskripsi=?, gambar=? WHERE id_produk=?");
            if (!$stmt) throw new Exception('Gagal menyiapkan pembaruan produk.');
            mysqli_stmt_bind_param($stmt, 'issisddissi', $id_kategori, $target_gender, $jenis_olahraga, $is_new, $nama, $harga, $promo, $stok, $deskripsi, $gambar_utama, $id);
        } else {
            $stmt = mysqli_prepare($koneksi, "UPDATE produk SET id_kategori=?, target_gender=?, jenis_olahraga=?, is_new=?, nama_produk=?, harga_jual=?, promo=?, stok=?, deskripsi=? WHERE id_produk=?");
            if (!$stmt) throw new Exception('Gagal menyiapkan pembaruan produk.');
            mysqli_stmt_bind_param($stmt, 'issisddisi', $id_kategori, $target_gender, $jenis_olahraga, $is_new, $nama, $harga, $promo, $stok, $deskripsi, $id);
        }
        if (!mysqli_stmt_execute($stmt)) throw new Exception('Gagal memperbarui data produk.');
        mysqli_stmt_close($stmt);

        $stmt = mysqli_prepare($koneksi, "UPDATE varian_produk SET status='nonaktif' WHERE id_produk=?");
        if (!$stmt) throw new Exception('Gagal menyiapkan pembaruan varian.');
        mysqli_stmt_bind_param($stmt, 'i', $id);
        if (!mysqli_stmt_execute($stmt)) throw new Exception('Gagal menonaktifkan varian lama.');
        mysqli_stmt_close($stmt);
    } else {
        $gambar_utama = $files ? $files[0]['nama_baru'] : null;
        $stmt = mysqli_prepare($koneksi, "INSERT INTO produk (id_kategori,target_gender,jenis_olahraga,is_new,nama_produk,harga_jual,promo,stok,deskripsi,gambar,status) VALUES (?,?,?,?,?,?,?,?,?,?, 'ready')");
        if (!$stmt) throw new Exception('Gagal menyiapkan penambahan produk.');
        mysqli_stmt_bind_param($stmt, 'issisddiss', $id_kategori, $target_gender, $jenis_olahraga, $is_new, $nama, $harga, $promo, $stok, $deskripsi, $gambar_utama);
        if (!mysqli_stmt_execute($stmt)) throw new Exception('Gagal menambahkan data produk.');
        $id_baru = mysqli_insert_id($koneksi);
        mysqli_stmt_close($stmt);
    }

    // Simpan/aktifkan varian.
    $sql_varian = $sedang_edit
        ? "INSERT INTO varian_produk (id_produk,label_varian,stok,status) VALUES (?,?,?,'aktif') ON DUPLICATE KEY UPDATE stok=VALUES(stok), status='aktif'"
        : "INSERT INTO varian_produk (id_produk,label_varian,stok,status) VALUES (?,?,?,'aktif')";
    $stmt_varian = mysqli_prepare($koneksi, $sql_varian);
    if (!$stmt_varian) throw new Exception('Gagal menyiapkan penyimpanan varian.');
    foreach ($daftar_varian as $varian) {
        mysqli_stmt_bind_param($stmt_varian, 'isi', $id_baru, $varian['label'], $varian['stok']);
        if (!mysqli_stmt_execute($stmt_varian)) throw new Exception('Gagal menyimpan varian produk.');
    }
    mysqli_stmt_close($stmt_varian);

    if ($kelolaGaleri) {
        $galeriDatabase = [];
        $stmt = mysqli_prepare(
            $koneksi,
            "SELECT id_gambar, nama_gambar
             FROM gambar_produk
             WHERE id_produk = ?
             ORDER BY urutan ASC, id_gambar ASC
             FOR UPDATE"
        );
        if (!$stmt) throw new Exception('Gagal mengambil galeri tersimpan.');
        mysqli_stmt_bind_param($stmt, 'i', $id_baru);
        if (!mysqli_stmt_execute($stmt)) throw new Exception('Gagal membaca galeri tersimpan.');
        $result = mysqli_stmt_get_result($stmt);
        while ($row = mysqli_fetch_assoc($result)) {
            $galeriDatabase[(int) $row['id_gambar']] = $row['nama_gambar'];
        }
        mysqli_stmt_close($stmt);

        $idsDiharapkan = array_keys($galeriDatabase);
        $adaFotoUtamaTerpisah = !empty($gambar_utama_lama) &&
            !in_array($gambar_utama_lama, $galeriDatabase, true);
        if ($adaFotoUtamaTerpisah) $idsDiharapkan[] = 0;

        $idsDikirim = [];
        $metadataById = [];
        foreach ($galeriLama as $foto) {
            $id_gambar = (int) $foto['id_gambar'];
            if (isset($metadataById[$id_gambar])) {
                throw new InvalidArgumentException('Data galeri berisi foto duplikat.');
            }
            $metadataById[$id_gambar] = $foto;
            $idsDikirim[] = $id_gambar;
        }
        sort($idsDiharapkan);
        sort($idsDikirim);
        if ($idsDiharapkan !== $idsDikirim) {
            throw new InvalidArgumentException('Galeri berubah. Muat ulang data produk sebelum menyimpan.');
        }

        foreach ($filesPengganti as $id_gambar => $foto) {
            if (!isset($metadataById[$id_gambar]) || $metadataById[$id_gambar]['hapus']) {
                throw new InvalidArgumentException('Foto pengganti tidak sesuai dengan galeri yang dipilih.');
            }
        }

        $stmt_varian_id = mysqli_prepare(
            $koneksi,
            "SELECT id_varian
             FROM varian_produk
             WHERE id_produk = ? AND label_varian = ? AND status = 'aktif'
             LIMIT 1"
        );
        if (!$stmt_varian_id) throw new Exception('Gagal menyiapkan pemetaan varian foto.');

        $simpanFoto = static function ($foto) use ($folder, &$paths_baru) {
            $tujuan = $folder . $foto['nama_baru'];
            if (!move_uploaded_file($foto['tmp_name'], $tujuan)) {
                throw new Exception('Salah satu foto gagal disimpan ke server.');
            }
            $paths_baru[] = $tujuan;
            return $foto['nama_baru'];
        };

        $fotoFinal = [];
        foreach ($galeriLama as $foto) {
            $id_gambar = (int) $foto['id_gambar'];
            $namaLama = $id_gambar === 0
                ? $gambar_utama_lama
                : $galeriDatabase[$id_gambar];

            if ($foto['hapus']) {
                if ($id_gambar > 0) {
                    $stmt_hapus = mysqli_prepare(
                        $koneksi,
                        "DELETE FROM gambar_produk WHERE id_gambar = ? AND id_produk = ?"
                    );
                    if (!$stmt_hapus) throw new Exception('Gagal menyiapkan penghapusan foto.');
                    mysqli_stmt_bind_param($stmt_hapus, 'ii', $id_gambar, $id_baru);
                    if (!mysqli_stmt_execute($stmt_hapus)) throw new Exception('Gagal menghapus foto galeri.');
                    mysqli_stmt_close($stmt_hapus);
                }
                $gambar_lama[] = $namaLama;
                continue;
            }

            $namaFoto = isset($filesPengganti[$id_gambar])
                ? $simpanFoto($filesPengganti[$id_gambar])
                : $namaLama;
            if ($namaFoto !== $namaLama) $gambar_lama[] = $namaLama;

            $labelVarian = trim($foto['label_varian']);
            $idVarianFoto = null;
            if ($labelVarian !== '') {
                mysqli_stmt_bind_param($stmt_varian_id, 'is', $id_baru, $labelVarian);
                if (!mysqli_stmt_execute($stmt_varian_id)) throw new Exception('Gagal mencari varian foto.');
                $hasilVarian = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt_varian_id));
                if (!$hasilVarian) throw new InvalidArgumentException('Varian untuk salah satu foto tidak ditemukan.');
                $idVarianFoto = (int) $hasilVarian['id_varian'];
            }

            $fotoFinal[] = [
                'id_gambar' => $id_gambar,
                'nama_gambar' => $namaFoto,
                'id_varian' => $idVarianFoto
            ];
        }
        mysqli_stmt_close($stmt_varian_id);

        foreach ($files as $index => $foto) {
            $namaFoto = $simpanFoto($foto);
            $labelVarian = trim($galeriBaruVarian[$index] ?? '');
            $idVarianFoto = null;
            if ($labelVarian !== '') {
                $stmt_varian_id = mysqli_prepare(
                    $koneksi,
                    "SELECT id_varian
                     FROM varian_produk
                     WHERE id_produk = ? AND label_varian = ? AND status = 'aktif'
                     LIMIT 1"
                );
                if (!$stmt_varian_id) throw new Exception('Gagal menyiapkan pemetaan varian foto baru.');
                mysqli_stmt_bind_param($stmt_varian_id, 'is', $id_baru, $labelVarian);
                if (!mysqli_stmt_execute($stmt_varian_id)) throw new Exception('Gagal mencari varian foto baru.');
                $hasilVarian = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt_varian_id));
                mysqli_stmt_close($stmt_varian_id);
                if (!$hasilVarian) throw new InvalidArgumentException('Varian untuk salah satu foto baru tidak ditemukan.');
                $idVarianFoto = (int) $hasilVarian['id_varian'];
            }
            $fotoFinal[] = [
                'id_gambar' => null,
                'nama_gambar' => $namaFoto,
                'id_varian' => $idVarianFoto
            ];
        }

        if (count($fotoFinal) > 4) {
            throw new InvalidArgumentException('Maksimal 4 foto untuk setiap produk.');
        }
        $jumlahGambar = count($fotoFinal);

        foreach ($fotoFinal as $index => $foto) {
            $urutan = $index + 1;
            if ($foto['id_gambar'] === 0) {
                if ($foto['id_varian'] !== null) {
                    $stmt_gambar = mysqli_prepare(
                        $koneksi,
                        "INSERT INTO gambar_produk (id_produk, id_varian, nama_gambar, urutan)
                         VALUES (?, ?, ?, ?)"
                    );
                    if (!$stmt_gambar) throw new Exception('Gagal menyiapkan penyimpanan foto utama-varian.');
                    mysqli_stmt_bind_param(
                        $stmt_gambar,
                        'iisi',
                        $id_baru,
                        $foto['id_varian'],
                        $foto['nama_gambar'],
                        $urutan
                    );
                    if (!mysqli_stmt_execute($stmt_gambar)) throw new Exception('Gagal menyimpan foto utama-varian.');
                    mysqli_stmt_close($stmt_gambar);
                }
                continue;
            }
            if ($foto['id_gambar'] !== null) {
                $stmt_gambar = mysqli_prepare(
                    $koneksi,
                    "UPDATE gambar_produk
                     SET id_varian = ?, nama_gambar = ?, urutan = ?
                     WHERE id_gambar = ? AND id_produk = ?"
                );
                if (!$stmt_gambar) throw new Exception('Gagal menyiapkan pembaruan pemetaan foto.');
                mysqli_stmt_bind_param(
                    $stmt_gambar,
                    'isiii',
                    $foto['id_varian'],
                    $foto['nama_gambar'],
                    $urutan,
                    $foto['id_gambar'],
                    $id_baru
                );
                if (!mysqli_stmt_execute($stmt_gambar)) throw new Exception('Gagal memperbarui pemetaan foto.');
                mysqli_stmt_close($stmt_gambar);
            } else {
                $stmt_gambar = mysqli_prepare(
                    $koneksi,
                    "INSERT INTO gambar_produk (id_produk, id_varian, nama_gambar, urutan)
                     VALUES (?, ?, ?, ?)"
                );
                if (!$stmt_gambar) throw new Exception('Gagal menyiapkan penyimpanan galeri.');
                mysqli_stmt_bind_param(
                    $stmt_gambar,
                    'iisi',
                    $id_baru,
                    $foto['id_varian'],
                    $foto['nama_gambar'],
                    $urutan
                );
                if (!mysqli_stmt_execute($stmt_gambar)) throw new Exception('Gagal menyimpan data galeri foto.');
                mysqli_stmt_close($stmt_gambar);
            }
        }

        $gambar_utama = null;
        foreach ($fotoFinal as $foto) {
            if ($foto['id_varian'] === null) {
                $gambar_utama = $foto['nama_gambar'];
                break;
            }
        }
        if ($gambar_utama === null && $fotoFinal) {
            $gambar_utama = $fotoFinal[0]['nama_gambar'];
        }
        $stmt = mysqli_prepare($koneksi, "UPDATE produk SET gambar = ? WHERE id_produk = ?");
        if (!$stmt) throw new Exception('Gagal menyiapkan foto utama produk.');
        mysqli_stmt_bind_param($stmt, 'si', $gambar_utama, $id_baru);
        if (!mysqli_stmt_execute($stmt)) throw new Exception('Gagal memperbarui foto utama produk.');
        mysqli_stmt_close($stmt);
    } elseif ($files) {
        // Dukungan untuk klien lama yang masih mengganti galeri secara keseluruhan.
        $stmt = mysqli_prepare($koneksi, "DELETE FROM gambar_produk WHERE id_produk=?");
        if (!$stmt) throw new Exception('Gagal menyiapkan penggantian galeri.');
        mysqli_stmt_bind_param($stmt, 'i', $id_baru);
        if (!mysqli_stmt_execute($stmt)) throw new Exception('Gagal menghapus data galeri lama.');
        mysqli_stmt_close($stmt);

        $stmt_gambar = mysqli_prepare($koneksi, "INSERT INTO gambar_produk (id_produk,nama_gambar,urutan) VALUES (?,?,?)");
        if (!$stmt_gambar) throw new Exception('Gagal menyiapkan penyimpanan galeri.');
        foreach ($files as $index => $foto) {
            $tujuan = $folder . $foto['nama_baru'];
            if (!move_uploaded_file($foto['tmp_name'], $tujuan)) throw new Exception('Salah satu foto gagal disimpan ke server.');
            $paths_baru[] = $tujuan;
            $urutan = $index + 1;
            mysqli_stmt_bind_param($stmt_gambar, 'isi', $id_baru, $foto['nama_baru'], $urutan);
            if (!mysqli_stmt_execute($stmt_gambar)) throw new Exception('Gagal menyimpan data galeri foto.');
        }
        mysqli_stmt_close($stmt_gambar);
        $jumlahGambar = count($files);
    }

    if (!mysqli_commit($koneksi)) {
        throw new Exception('Gagal menyimpan transaksi produk.');
    }
    $transaksiSelesai = true;

    // Hapus file lama setelah transaksi berhasil.
    foreach (array_unique($gambar_lama) as $nama_lama) {
        if ($nama_lama) {
            $path = $folder . basename($nama_lama);
            $stmt = mysqli_prepare(
                $koneksi,
                "SELECT
                    (SELECT COUNT(*) FROM produk WHERE gambar = ?) +
                    (SELECT COUNT(*) FROM gambar_produk WHERE nama_gambar = ?) AS jumlah_referensi"
            );
            if (!$stmt) {
                error_log('Gagal menyiapkan pemeriksaan referensi foto lama.');
                continue;
            }
            mysqli_stmt_bind_param($stmt, 'ss', $nama_lama, $nama_lama);
            if (!mysqli_stmt_execute($stmt)) {
                error_log('Gagal memeriksa referensi foto lama.');
                mysqli_stmt_close($stmt);
                continue;
            }
            $referencias = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
            mysqli_stmt_close($stmt);
            if ((int) $referencias['jumlah_referensi'] === 0 && is_file($path) && !unlink($path)) {
                error_log('Gagal menghapus file foto lama: ' . basename($path));
            }
        }
    }

    kirim_json(true, $sedang_edit ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.', [
        'id_produk' => $id_baru,
        'nama_produk' => $nama,
        'jumlah_gambar' => $jumlahGambar,
        'gambar' => $gambar_utama
    ]);
} catch (InvalidArgumentException $e) {
    if (!$transaksiSelesai) {
        mysqli_rollback($koneksi);
        foreach ($paths_baru as $path) {
            if (is_file($path)) unlink($path);
        }
    }
    kirim_json(false, $e->getMessage(), null, 422);
} catch (Throwable $e) {
    if (!$transaksiSelesai) {
        mysqli_rollback($koneksi);
        foreach ($paths_baru as $path) {
            if (is_file($path)) unlink($path);
        }
    }
    error_log('Penyimpanan produk gagal: ' . $e->getMessage());
    kirim_json(false, 'Produk gagal disimpan. Periksa data dan coba kembali.', null, 500);
}
