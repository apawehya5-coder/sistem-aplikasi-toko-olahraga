const API = '../../api';

const categoryList = document.getElementById('categoryList');
const categorySelect = document.getElementById('productCategory');
const productTableBody = document.getElementById('productTableBody');
const productForm = document.getElementById('productForm');
const inputVarian = document.getElementById('productVariants');
const inputGambar = document.getElementById('productImage');
const galeriBaru = document.getElementById('newProductGallery');
let daftarLabelVarian = [];
let urlPreviewBaru = [];

function ambilLabelVarian() {
    return inputVarian.value
        .split(/\r\n|\r|\n/)
        .map(baris => baris.trim().split('|')[0].trim())
        .filter(Boolean);
}

function buatPilihanVarian(nilaiTerpilih = '', sertakanNilaiLama = false) {
    const pilihan = document.createElement('select');
    pilihan.className = 'gallery-variant-select';

    const umum = document.createElement('option');
    umum.value = '';
    umum.textContent = 'Foto umum / fallback';
    pilihan.appendChild(umum);

    const label = [...daftarLabelVarian];
    if (
        sertakanNilaiLama &&
        nilaiTerpilih &&
        !label.some(item => item.toLocaleLowerCase() === nilaiTerpilih.toLocaleLowerCase())
    ) {
        label.push(nilaiTerpilih);
    }

    label.forEach(item => {
        const option = document.createElement('option');
        option.value = item;
        option.textContent = item;
        pilihan.appendChild(option);
    });

    pilihan.value = nilaiTerpilih || '';
    return pilihan;
}

function perbaruiPilihanVarian() {
    daftarLabelVarian = ambilLabelVarian();

    document.querySelectorAll('.existing-photo-item .gallery-variant-select')
        .forEach(pilihan => {
            const nilai = pilihan.value;
            const diperbarui = buatPilihanVarian(nilai, true);
            diperbarui.setAttribute(
                'aria-label',
                pilihan.getAttribute('aria-label') || 'Varian foto'
            );
            pilihan.replaceWith(diperbarui);
        });

    galeriBaru.querySelectorAll('.gallery-variant-select')
        .forEach(pilihan => {
            const nilai = pilihan.value;
            const diperbarui = buatPilihanVarian(nilai);
            diperbarui.classList.add('new-gallery-variant-select');
            diperbarui.dataset.index = pilihan.dataset.index;
            diperbarui.setAttribute(
                'aria-label',
                pilihan.getAttribute('aria-label') || 'Varian foto baru'
            );
            pilihan.replaceWith(diperbarui);
        });
}

// Menampilkan dan mengatur foto produk yang sudah tersimpan.
function tampilkanPreviewFoto(produk) {
    const container = document.getElementById('existingProductGallery');

    if (!container) return;

    container.replaceChildren();
    const daftarFoto = [...(produk.galeri || [])];
    if (
        produk.gambar &&
        !daftarFoto.some(item => item.nama_gambar === produk.gambar)
    ) {
        daftarFoto.unshift({
            id_gambar: 0,
            nama_gambar: produk.gambar,
            id_varian: null,
            label_varian: null,
            urutan: 0
        });
    }

    if (daftarFoto.length === 0) {
        container.textContent = 'Belum ada foto tersimpan.';
        return;
    }

    const judul = document.createElement('p');
    judul.textContent = 'Foto tersimpan (atur warna, hapus, atau ganti per foto):';
    container.appendChild(judul);

    daftarFoto.forEach((foto, index) => {
        const pembungkus = document.createElement('div');
        pembungkus.className = 'existing-photo-item';
        pembungkus.dataset.idGambar = String(foto.id_gambar || 0);

        const img = document.createElement('img');
        img.src = `../../uploads/products/${encodeURIComponent(foto.nama_gambar)}`;
        img.alt = `Foto produk ${index + 1}`;

        const label = document.createElement('small');
        label.textContent = foto.label_varian
            ? `Varian: ${foto.label_varian}`
            : `Foto ${index + 1}`;

        const pilihVarian = buatPilihanVarian(foto.label_varian || '', true);
        pilihVarian.setAttribute('aria-label', `Varian foto ${index + 1}`);

        const labelGanti = document.createElement('label');
        labelGanti.className = 'gallery-replacement-label';
        labelGanti.textContent = 'Ganti foto';
        const inputGanti = document.createElement('input');
        inputGanti.type = 'file';
        inputGanti.accept = 'image/jpeg,image/png,image/webp';
        inputGanti.className = 'gallery-replacement-input';
        labelGanti.appendChild(inputGanti);

        const labelHapus = document.createElement('label');
        labelHapus.className = 'gallery-remove-label';
        const inputHapus = document.createElement('input');
        inputHapus.type = 'checkbox';
        inputHapus.className = 'gallery-remove-input';
        labelHapus.append(inputHapus, document.createTextNode(' Hapus'));

        pembungkus.append(img, label, pilihVarian, labelGanti, labelHapus);
        container.appendChild(pembungkus);
    });
}

function tampilkanPreviewFotoBaru() {
    urlPreviewBaru.forEach(url => URL.revokeObjectURL(url));
    urlPreviewBaru = [];
    galeriBaru.replaceChildren();

    Array.from(inputGambar.files).forEach((file, index) => {
        const pembungkus = document.createElement('div');
        pembungkus.className = 'new-photo-item';

        const img = document.createElement('img');
        const url = URL.createObjectURL(file);
        urlPreviewBaru.push(url);
        img.src = url;
        img.alt = `Pratinjau foto baru ${index + 1}`;

        const nama = document.createElement('small');
        nama.textContent = file.name;

        const pilihVarian = buatPilihanVarian();
        pilihVarian.classList.add('new-gallery-variant-select');
        pilihVarian.dataset.index = String(index);
        pilihVarian.setAttribute('aria-label', `Varian foto baru ${index + 1}`);

        pembungkus.append(img, nama, pilihVarian);
        galeriBaru.appendChild(pembungkus);
    });
}

inputVarian.addEventListener('input', perbaruiPilihanVarian);
inputGambar.addEventListener('change', tampilkanPreviewFotoBaru);

// ========================================
// MEMUAT KATEGORI
// ========================================

async function muatKategori() {
    categoryList.textContent = 'Memuat kategori...';
    try {
        const response = await fetch(`${API}/kategori/list.php`);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat kategori.');
        }

        categoryList.innerHTML = '';
        categorySelect.innerHTML =
            '<option value="">Pilih kategori</option>';

        hasil.data.forEach(kategori => {
            const item = document.createElement('div');
            item.className = 'category-item';

            const nama = document.createElement('span');
            nama.className = 'category-name';
            nama.textContent = kategori.nama_kategori;

            const actions = document.createElement('div');
            actions.className = 'category-actions';

            const tombolUbah = document.createElement('button');
            tombolUbah.type = 'button';
            tombolUbah.textContent = 'Ubah';
            tombolUbah.dataset.aksi = 'ubah';
            tombolUbah.dataset.id = kategori.id_kategori;
            tombolUbah.dataset.nama = kategori.nama_kategori;
            tombolUbah.dataset.deskripsi = kategori.deskripsi || '';

            const pemisah = document.createTextNode(' • ');

            const tombolHapus = document.createElement('button');
            tombolHapus.type = 'button';
            tombolHapus.textContent = 'Hapus';
            tombolHapus.dataset.aksi = 'hapus';
            tombolHapus.dataset.id = kategori.id_kategori;
            tombolHapus.dataset.nama = kategori.nama_kategori;

            actions.append(tombolUbah, pemisah, tombolHapus);
            item.append(nama, actions);
            categoryList.appendChild(item);

            const option = document.createElement('option');
            option.value = kategori.id_kategori;
            option.textContent = kategori.nama_kategori;
            categorySelect.appendChild(option);
        });

    } catch (error) {
        console.error('Gagal memuat kategori:', error);
        categoryList.textContent = 'Gagal memuat kategori.';
    }
}

// ========================================
// MEMUAT PRODUK
// ========================================

async function muatProduk() {
    productTableBody.innerHTML =
        '<tr><td colspan="7">Memuat produk...</td></tr>';
    try {
        const response = await fetch(`${API}/produk/list.php`);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat produk.');
        }

        productTableBody.innerHTML = '';

        if (!hasil.data || hasil.data.length === 0) {
            productTableBody.innerHTML =
                '<tr><td colspan="7">Belum ada produk.</td></tr>';
            return;
        }

        hasil.data.forEach(produk => {
            const baris = document.createElement('tr');

            const kolom = [
                produk.id_produk,
                produk.nama_produk,
                produk.nama_kategori || '-',
                formatRupiah(produk.harga_jual),
                Number(produk.promo) > 0
                    ? formatRupiah(produk.promo)
                    : '-',
                produk.stok
            ];

            kolom.forEach(nilai => {
                const td = document.createElement('td');
                td.textContent = nilai;
                baris.appendChild(td);
            });

            const aksi = document.createElement('td');
            aksi.className = 'product-actions';

            const tombolUbah = document.createElement('button');
            tombolUbah.type = 'button';
            tombolUbah.textContent = 'Ubah';
            tombolUbah.dataset.aksi = 'ubah';
            tombolUbah.dataset.id = produk.id_produk;

            const tombolHapus = document.createElement('button');
            tombolHapus.type = 'button';
            tombolHapus.textContent = 'Hapus';
            tombolHapus.dataset.aksi = 'hapus';
            tombolHapus.dataset.id = produk.id_produk;

            aksi.append(
                tombolUbah,
                document.createTextNode(' • '),
                tombolHapus
            );

            baris.appendChild(aksi);
            productTableBody.appendChild(baris);
        });

    } catch (error) {
        console.error('Gagal memuat produk:', error);
        productTableBody.innerHTML =
            '<tr><td colspan="7">Gagal memuat produk.</td></tr>';
    }
}

// ========================================
// FORMAT RUPIAH
// ========================================

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(angka);
}

// ========================================
// MULAI HALAMAN
// ========================================

async function mulai() {
    await muatKategori();
    await muatProduk();
}

mulai();

// ========================================
// TAMBAH KATEGORI
// ========================================

document.getElementById('addCategoryBtn')
    .addEventListener('click', async function () {

        const nama = await window.sportshopNotifications.prompt(
            'Masukkan nama kategori baru:'
        );

        if (nama === null) return;

        if (!nama.trim()) {
            window.sportshopNotifications.toast('Nama kategori wajib diisi.');
            return;
        }

        const deskripsi = await window.sportshopNotifications.prompt(
            'Masukkan deskripsi kategori:'
        ) || '';

        const selesaiLoading = window.sportshopLoading.button(
            this,
            'Menyimpan kategori...'
        );
        try {
            const response = await fetch(`${API}/kategori/tambah.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    nama_kategori: nama.trim(),
                    deskripsi: deskripsi.trim()
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(
                    hasil.pesan || 'Gagal menambahkan kategori.'
                );
            }

            window.sportshopNotifications.toast(hasil.pesan);
            await muatKategori();

        } catch (error) {
            console.error(error);
            window.sportshopNotifications.toast(error.message || 'Gagal menghubungi server.');
        } finally {
            await selesaiLoading();
        }
    });

// ========================================
// UBAH DAN HAPUS KATEGORI
// ========================================

categoryList.addEventListener('click', async function (event) {
    const tombol = event.target.closest('button[data-aksi]');

    if (!tombol) return;

    const aksi = tombol.dataset.aksi;
    const id = tombol.dataset.id;
    const nama = tombol.dataset.nama;

    if (aksi === 'ubah') {
        const namaBaru = await window.sportshopNotifications.prompt(
            'Ubah nama kategori:',
            nama
        );

        if (namaBaru === null) return;

        if (!namaBaru.trim()) {
            window.sportshopNotifications.toast('Nama kategori wajib diisi.');
            return;
        }

        const deskripsiBaru = await window.sportshopNotifications.prompt(
            'Ubah deskripsi kategori:',
            tombol.dataset.deskripsi
        );

        if (deskripsiBaru === null) return;

        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Memperbarui kategori...'
        );
        try {
            const response = await fetch(`${API}/kategori/ubah.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_kategori: id,
                    nama_kategori: namaBaru.trim(),
                    deskripsi: deskripsiBaru.trim()
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(
                    hasil.pesan || 'Gagal mengubah kategori.'
                );
            }

            window.sportshopNotifications.toast(hasil.pesan);

            await muatKategori();
            await muatProduk();

        } catch (error) {
            console.error(error);
            window.sportshopNotifications.toast(error.message || 'Gagal menghubungi server.');
        } finally {
            await selesaiLoading();
        }
    }

    if (aksi === 'hapus') {
        const yakin = await window.sportshopNotifications.confirm(
            `Yakin ingin menghapus kategori "${nama}"?`
        );

        if (!yakin) return;

        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Menghapus kategori...'
        );
        try {
            const response = await fetch(`${API}/kategori/hapus.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_kategori: id
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(
                    hasil.pesan || 'Gagal menghapus kategori.'
                );
            }

            window.sportshopNotifications.toast(hasil.pesan);

            await muatKategori();
            await muatProduk();

        } catch (error) {
            console.error(error);
            window.sportshopNotifications.toast(error.message || 'Gagal menghubungi server.');
        } finally {
            await selesaiLoading();
        }
    }
});

// ========================================
// SIMPAN PRODUK
// ========================================

productForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const tombolSimpan = productForm.querySelector('.save-product-btn');

    const idProduk = document.getElementById('productId').value;
    const daftarGambar = Array.from(inputGambar.files);
    const sedangEdit = idProduk !== '';
    const metadataGaleri = Array.from(
        document.querySelectorAll('#existingProductGallery .existing-photo-item')
    ).map(item => ({
        id_gambar: Number(item.dataset.idGambar),
        label_varian: item.querySelector('.gallery-variant-select').value,
        hapus: item.querySelector('.gallery-remove-input').checked
    }));
    const fotoPengganti = Array.from(
        document.querySelectorAll('.gallery-replacement-input')
    ).filter(input => input.files.length > 0);
    const jumlahTersisa = metadataGaleri.filter(item => !item.hapus).length;
    const labelValid = new Set(
        ambilLabelVarian().map(label => label.toLocaleLowerCase())
    );

    if (jumlahTersisa + daftarGambar.length > 4) {
        window.sportshopNotifications.toast('Jumlah foto tersimpan dan baru tidak boleh lebih dari 4.');
        return;
    }

    const semuaFile = [
        ...daftarGambar,
        ...fotoPengganti.map(input => input.files[0])
    ];
    if (semuaFile.some(file =>
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 2 * 1024 * 1024
    )) {
        window.sportshopNotifications.toast('Foto harus JPG, PNG, atau WEBP dengan ukuran maksimal 2 MB.');
        return;
    }

    const idFotoDihapus = new Set(
        metadataGaleri.filter(item => item.hapus).map(item => item.id_gambar)
    );
    if (fotoPengganti.some(input =>
        idFotoDihapus.has(Number(input.closest('.existing-photo-item').dataset.idGambar))
    )) {
        window.sportshopNotifications.toast('Foto yang ditandai untuk dihapus tidak dapat sekaligus diganti.');
        return;
    }

    for (const item of metadataGaleri) {
        if (
            !item.hapus &&
            item.label_varian &&
            !labelValid.has(item.label_varian.toLocaleLowerCase())
        ) {
            window.sportshopNotifications.toast(`Varian foto "${item.label_varian}" sudah tidak ada. Pilih varian aktif atau Foto umum / fallback.`);
            return;
        }
    }

    const formData = new FormData();

    formData.append('id_produk', idProduk);
    formData.append('id_kategori', categorySelect.value);

    formData.append(
        'nama_produk',
        document.getElementById('productName').value.trim()
    );

    formData.append(
        'harga_jual',
        document.getElementById('productPrice').value
    );

    formData.append(
        'promo',
        document.getElementById('productPromo').value || '0'
    );

    formData.append(
        'varian',
        document.getElementById('productVariants').value.trim()
    );

    formData.append(
        'deskripsi',
        document.getElementById('productDescription').value.trim()
    );

    formData.append(
        'target_gender',
        document.getElementById('productGender').value
    );

    formData.append(
        'jenis_olahraga',
        document.getElementById('productSport').value
    );

    formData.append(
        'is_new',
        document.getElementById('productIsNew').value
    );

    if (daftarGambar.length > 4) {
        window.sportshopNotifications.toast('Maksimal 4 foto untuk setiap produk.');
        return;
    }

    formData.append('galeri_lama', JSON.stringify(metadataGaleri));
    formData.append(
        'galeri_baru_varian',
        JSON.stringify(
            Array.from(
                document.querySelectorAll('.new-gallery-variant-select')
            ).map(pilihan => pilihan.value)
        )
    );

    daftarGambar.forEach(file => {
        formData.append('gambar[]', file);
    });
    fotoPengganti.forEach(input => {
        const item = input.closest('.existing-photo-item');
        formData.append(
            `gambar_ganti[${item.dataset.idGambar}]`,
            input.files[0]
        );
    });

    if (
        !formData.get('id_kategori') ||
        !formData.get('nama_produk') ||
        !formData.get('harga_jual') ||
        !formData.get('varian')
    ) {
        window.sportshopNotifications.toast('Mohon lengkapi data produk wajib.');
        return;
    }

    const selesaiLoading = window.sportshopLoading.button(
        tombolSimpan,
        sedangEdit ? 'Memperbarui produk...' : 'Menyimpan produk...'
    );
    let berhasil = false;
    try {
        const response = await fetch(`${API}/produk/simpan.php`, {
            method: 'POST',
            body: formData
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal menyimpan produk.');
        }

        window.sportshopNotifications.toast(hasil.pesan);
        berhasil = true;

        productForm.reset();
        resetFormProduk();

        await muatProduk();
        await muatKategori();

    } catch (error) {
        console.error(error);
        window.sportshopNotifications.toast(error.message || 'Terjadi kesalahan.');

    } finally {
        await selesaiLoading();
        if (berhasil) {
            tombolSimpan.disabled = false;
            tombolSimpan.textContent = 'SIMPAN PRODUK';
        }
    }
});

// ========================================
// TOMBOL UBAH DAN HAPUS PRODUK
// ========================================

productTableBody.addEventListener('click', async function (event) {
    const tombol = event.target.closest('button[data-aksi]');

    if (!tombol) return;

    const aksi = tombol.dataset.aksi;
    const id = tombol.dataset.id;

    if (!id) {
        window.sportshopNotifications.toast('ID produk tidak ditemukan.');
        return;
    }

    // ------------------------------------
    // HAPUS PRODUK
    // ------------------------------------

    if (aksi === 'hapus') {
        const yakin = await window.sportshopNotifications.confirm(
            'Yakin ingin menghapus produk ini?',
            { danger: true, confirmText: 'Hapus produk' }
        );

        if (!yakin) return;

        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Menghapus produk...'
        );
        try {
            const response = await fetch(`${API}/produk/hapus.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_produk: id
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(
                    hasil.pesan || 'Gagal menghapus produk.'
                );
            }

            if (
                document.getElementById('productId').value === id
            ) {
                productForm.reset();
                resetFormProduk();
            }

            window.sportshopNotifications.toast(hasil.pesan);
            await muatProduk();

        } catch (error) {
            console.error(error);
            window.sportshopNotifications.toast(error.message || 'Terjadi kesalahan.');
        } finally {
            await selesaiLoading();
        }

        return;
    }

    if (aksi !== 'ubah') return;

    // ------------------------------------
    // AMBIL DATA PRODUK
    // ------------------------------------

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Memuat data produk...'
    );
    try {
        inputGambar.value = '';
        tampilkanPreviewFotoBaru();

        const response = await fetch(`${API}/produk/list.php`);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(
                hasil.pesan || 'Gagal mengambil data produk.'
            );
        }

        const produk = hasil.data.find(
            item => String(item.id_produk) === String(id)
        );

        if (!produk) {
            throw new Error('Produk tidak ditemukan.');
        }

        // Ambil foto utama dan galeri produk.
        const responseDetail = await fetch(
            `${API}/produk/detail-publik.php?id_produk=${encodeURIComponent(id)}`
        );
        const hasilDetail = await responseDetail.json();

        if (!responseDetail.ok || !hasilDetail.sukses) {
            throw new Error(
                hasilDetail.pesan || 'Gagal mengambil galeri foto.'
            );
        }

        // --------------------------------
        // AMBIL VARIAN PRODUK
        // --------------------------------

        const responseVarian = await fetch(
            `${API}/produk/varian-publik.php?id_produk=${encodeURIComponent(id)}`
        );

        const hasilVarian = await responseVarian.json();

        if (!responseVarian.ok || !hasilVarian.sukses) {
            throw new Error(
                hasilVarian.pesan || 'Gagal mengambil varian produk.'
            );
        }

        const daftarVarian = hasilVarian.data?.items || [];
        daftarLabelVarian = daftarVarian.map(varian => varian.label_varian);

        if (daftarVarian.length === 0) {
            throw new Error(
                'Produk ini tidak memiliki varian aktif. Data edit dibatalkan agar varian tidak terhapus.'
            );
        }

        const teksVarian = daftarVarian.map(varian => {
            return `${varian.label_varian}|${varian.stok}`;
        }).join('\n');

        tampilkanPreviewFoto(hasilDetail.data);

        // --------------------------------
        // ISI FORM PRODUK
        // --------------------------------

        document.getElementById('productId').value =
            produk.id_produk;

        document.getElementById('productName').value =
            produk.nama_produk;

        categorySelect.value = produk.id_kategori;

        document.getElementById('productPrice').value =
            produk.harga_jual;

        document.getElementById('productPromo').value =
            produk.promo;

        document.getElementById('productDescription').value =
            produk.deskripsi || '';

        document.getElementById('productVariants').value =
            teksVarian;

        document.getElementById('productGender').value =
            produk.target_gender || 'unisex';

        document.getElementById('productSport').value =
            produk.jenis_olahraga || '';

        document.getElementById('productIsNew').value =
            String(produk.is_new ?? 0);

        document.getElementById('formTitle').textContent =
            'UBAH DATA PRODUK';

        const tombolSimpan = productForm.querySelector(
            '.save-product-btn'
        );

        tombolSimpan.textContent = 'UPDATE PRODUK';

        document.getElementById('imageHint').textContent =
            produk.gambar
                ? 'Ubah varian, hapus, atau ganti foto tersimpan. Foto baru ditambahkan ke galeri.'
                : 'Belum ada foto tersimpan. Pilih maksimal 4 foto.';

        productForm.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });

    } catch (error) {
        console.error(error);
        window.sportshopNotifications.toast(error.message || 'Gagal mengambil data produk.');

    } finally {
        await selesaiLoading();
    }
});

// ========================================
// RESET FORM PRODUK
// ========================================

function resetFormProduk() {
    urlPreviewBaru.forEach(url => URL.revokeObjectURL(url));
    urlPreviewBaru = [];
    daftarLabelVarian = [];
    galeriBaru.replaceChildren();
    document.getElementById('productId').value = '';

    document.getElementById('formTitle').textContent =
        'TAMBAH PRODUK BARU';

    document.getElementById('imageHint').textContent =
        'Foto umum menjadi fallback. Pilih varian/warna untuk foto khusus.';

    document.getElementById('existingProductGallery').replaceChildren();

    document.getElementById('productGender').value = 'unisex';
    document.getElementById('productSport').value = '';
    document.getElementById('productIsNew').value = '0';

    const tombolSimpan = productForm.querySelector('.save-product-btn');
    tombolSimpan.textContent = 'SIMPAN PRODUK';
}

// ========================================
// TOMBOL BATAL EDIT
// ========================================

document.getElementById('cancelEditBtn')
    .addEventListener('click', function () {

        productForm.reset();
        resetFormProduk();
    });