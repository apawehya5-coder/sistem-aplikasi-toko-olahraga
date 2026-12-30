document.addEventListener('DOMContentLoaded', () => {
    const parameter = new URLSearchParams(window.location.search);
    const idProduk = parameter.get('id_produk');

    const gambar = document.getElementById('detailGambar');
    const thumbnails = document.getElementById('detailThumbnails');
    const kategori = document.getElementById('detailKategori');
    const nama = document.getElementById('detailNama');
    const harga = document.getElementById('detailHarga');
    const deskripsi = document.getElementById('detailDeskripsi');
    const stok = document.getElementById('detailStok');
    const jumlah = document.getElementById('quantity');
    const variantOptions = document.getElementById('variantOptions');
    const tombolKeranjang = document.getElementById('addToCart');
    const tombolFavorit = document.getElementById('addToFavorite');
    const imageViewer = document.getElementById('detailImageViewer');
    const imageViewerImage = document.getElementById('detailImageViewerImage');
    const imageViewerClose = document.getElementById('detailImageViewerClose');

    let stokTersedia = 0;
    let idVarianTerpilih = null;
    let produkSiap = false;
    let detailProduk = null;

    // Pastikan elemen HTML yang diperlukan tersedia.
    if (
        !gambar || !kategori || !nama || !harga ||
        !deskripsi || !stok || !jumlah || !variantOptions ||
        !tombolKeranjang || !tombolFavorit
    ) {
        console.error('Elemen HTML detail produk tidak lengkap.');
        return;
    }

    function rupiah(nilai) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(nilai) || 0);
    }

    function aman(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    async function ambilJSON(url, opsi = {}) {
        const response = await fetch(url, {
            credentials: 'same-origin',
            ...opsi
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(
                hasil.pesan || 'Terjadi kesalahan pada server.'
            );
        }

        return hasil;
    }

    // Semua foto tetap tersedia; hanya foto utama yang mengikuti varian.
    function tampilkanGaleri(produk, idVarian) {
        const galeri = produk.galeri || [];
        const daftarFoto = [];
        const namaFotoTerpakai = new Set();

        function tambahFoto(namaFile, idVarianFoto) {
            if (!namaFile || namaFotoTerpakai.has(namaFile)) return;
            namaFotoTerpakai.add(namaFile);
            daftarFoto.push({
                nama_gambar: namaFile,
                id_varian: idVarianFoto
            });
        }

        if (
            produk.gambar &&
            !galeri.some(item => item.nama_gambar === produk.gambar)
        ) {
            tambahFoto(produk.gambar, null);
        }

        galeri.forEach(item => {
            tambahFoto(item.nama_gambar, item.id_varian);
        });

        if (daftarFoto.length === 0) {
            gambar.innerHTML =
                '<div class="image-placeholder">🏅</div>';
            if (thumbnails) thumbnails.replaceChildren();
            return;
        }

        const indeksVarian = daftarFoto.findIndex(item =>
            item.id_varian !== null &&
            Number(item.id_varian) === Number(idVarian)
        );
        const indeksFotoUtama = daftarFoto.findIndex(item =>
            item.nama_gambar === produk.gambar
        );
        const indeksFotoUmum = daftarFoto.findIndex(item =>
            item.id_varian === null
        );
        const indeksAwal = indeksVarian >= 0
            ? indeksVarian
            : indeksFotoUmum >= 0
                ? indeksFotoUmum
                : indeksFotoUtama >= 0
                    ? indeksFotoUtama
                    : 0;

        function gantiFoto(indeks, tombolAktif) {
            const foto = daftarFoto[indeks];
            const img = document.createElement('img');
            img.src =
                `../../uploads/products/${encodeURIComponent(foto.nama_gambar)}`;
            img.alt = produk.nama_produk || 'Foto produk';
            img.onerror = () => {
                gambar.innerHTML =
                    '<div class="image-placeholder">🏅</div>';
            };
            gambar.replaceChildren(img);

            if (thumbnails) {
                thumbnails.querySelectorAll('.product-thumbnail')
                    .forEach(tombol => tombol.classList.remove('active'));
                if (tombolAktif) tombolAktif.classList.add('active');
            }
        }

        if (thumbnails) thumbnails.replaceChildren();
        gantiFoto(indeksAwal, null);

        if (thumbnails) {
            daftarFoto.forEach((foto, index) => {
                const tombol = document.createElement('button');
                tombol.type = 'button';
                tombol.className = 'product-thumbnail';
                tombol.setAttribute('aria-label', `Lihat foto ${index + 1}`);

                const img = document.createElement('img');
                img.src =
                    `../../uploads/products/${encodeURIComponent(foto.nama_gambar)}`;
                img.alt = `Foto ${index + 1} ${produk.nama_produk}`;
                tombol.appendChild(img);
                tombol.addEventListener('click', () => {
                    gantiFoto(index, tombol);
                });
                thumbnails.appendChild(tombol);

                if (index === indeksAwal) tombol.classList.add('active');
            });
        }
    }

    // Memperbarui varian dan stok yang dipilih.
    function perbaruiStokVarian(tombol) {
        const semuaTombol =
            variantOptions.querySelectorAll('.variant-button');

        semuaTombol.forEach(item => {
            item.classList.remove('active');
        });

        if (!tombol) {
            idVarianTerpilih = null;
            stokTersedia = 0;
            produkSiap = false;

            stok.textContent = 'Pilih ukuran / varian';
            tombolKeranjang.disabled = true;
            tombolKeranjang.textContent = 'PILIH VARIAN';
            return;
        }

        tombol.classList.add('active');

        idVarianTerpilih = Number(tombol.dataset.idVarian);
        stokTersedia = Number(tombol.dataset.stok) || 0;

        stok.textContent = stokTersedia > 0
            ? `Stok tersedia: ${stokTersedia} pcs (realtime)`
            : 'Stok habis';

        jumlah.min = 1;
        jumlah.max = Math.max(stokTersedia, 1);
        jumlah.value = 1;

        produkSiap = stokTersedia > 0;

        tombolKeranjang.disabled = !produkSiap;
        tombolKeranjang.textContent = produkSiap
            ? 'ADD TO BAG'
            : 'STOK HABIS';

        if (detailProduk) {
            tampilkanGaleri(detailProduk, idVarianTerpilih);
        }
    }

    // Mengambil daftar varian dari database.
    async function muatVarian() {
        variantOptions.innerHTML = '<span>Memuat varian...</span>';

        const hasil = await ambilJSON(
            `../../api/produk/varian-publik.php?id_produk=${encodeURIComponent(idProduk)}`
        );

        const items = hasil.data?.items || [];

        if (items.length === 0) {
            throw new Error('Produk ini belum memiliki varian aktif.');
        }

        variantOptions.innerHTML = items.map(item => `
            <button
                type="button"
                class="variant-button"
                data-id-varian="${Number(item.id_varian)}"
                data-stok="${Number(item.stok)}"
                ${Number(item.stok) <= 0 ? 'disabled' : ''}
            >
                ${aman(item.label_varian)}
            </button>
        `).join('');

        const pertamaTersedia = variantOptions.querySelector(
            '.variant-button:not(:disabled)'
        );

        perbaruiStokVarian(pertamaTersedia);
    }


    // Mengambil dan menampilkan rating serta ulasan produk.
    async function muatUlasan() {
        const reviewAverage = document.getElementById('reviewAverage');
        const reviewStars = document.getElementById('reviewStars');
        const reviewCount = document.getElementById('reviewCount');
        const reviewList = document.getElementById('reviewList');

        if (!reviewAverage || !reviewStars || !reviewCount || !reviewList) {
            return;
        }

        try {
            const hasil = await ambilJSON(
                `../../api/rating/ulasan.php?id_produk=${encodeURIComponent(idProduk)}`
            );

            const data = hasil.data;
            const rata = Number(data.rata_rating) || 0;
            const jumlah = Number(data.jumlah_ulasan) || 0;

            reviewAverage.textContent = rata.toFixed(1);
            reviewStars.textContent =
                '★'.repeat(Math.round(rata)) +
                '☆'.repeat(5 - Math.round(rata));

            reviewCount.textContent = `${jumlah} ulasan`;

            const items = data.items || [];

            if (items.length === 0) {
                reviewList.innerHTML = '<p>Belum ada ulasan untuk produk ini.</p>';
                return;
            }

            reviewList.replaceChildren();

            items.forEach(item => {
                const article = document.createElement('article');
                article.className = 'review-item';

                const stars = document.createElement('strong');
                stars.textContent =
                    '★'.repeat(Number(item.rating)) +
                    '☆'.repeat(5 - Number(item.rating));

                const comment = document.createElement('p');
                comment.textContent = item.ulasan;

                const date = document.createElement('small');
                date.textContent = item.tanggal_ulasan;

                article.append(stars, comment, date);
                reviewList.appendChild(article);
            });

        } catch (error) {
            console.error('Gagal memuat ulasan:', error);
            reviewList.textContent = 'Ulasan belum dapat dimuat.';
        }
    }


    // Mengambil detail produk.
    async function muatDetail() {
        if (!idProduk || !/^\d+$/.test(idProduk)) {
            tampilkanError('ID produk tidak valid.');
            return;
        }

        try {
            const hasil = await ambilJSON(
                `../../api/produk/detail-publik.php?id_produk=${encodeURIComponent(idProduk)}`
            );

            const produk = hasil.data;

            document.title = `${produk.nama_produk} - OLAHRAGA`;

            kategori.textContent =
                produk.nama_kategori || 'Produk';

            nama.textContent =
                produk.nama_produk || 'Tanpa nama';

            deskripsi.textContent =
                produk.deskripsi || 'Belum ada deskripsi produk.';

            const hargaNormal = Number(produk.harga_jual) || 0;
            const hargaAkhir =
                Number(produk.harga_akhir) || hargaNormal;

            harga.innerHTML = hargaAkhir < hargaNormal
                ? `${rupiah(hargaAkhir)} <span class="old-price">${rupiah(hargaNormal)}</span>`
                : rupiah(hargaNormal);

            detailProduk = produk;

            await muatVarian();
            await muatUlasan();

        } catch (error) {
            console.error('Gagal memuat detail produk:', error);
            tampilkanError(error.message);
        }
    }

    // Menampilkan pesan jika detail atau varian gagal dimuat.
    function tampilkanError(pesan) {
        produkSiap = false;
        idVarianTerpilih = null;
        stokTersedia = 0;

        nama.textContent = pesan;
        kategori.textContent = '';
        deskripsi.textContent = '';
        harga.textContent = '';
        stok.textContent = '';

        // Menggunakan variantOptions, bukan variantSelect.
        variantOptions.innerHTML =
            '<span>Varian tidak tersedia</span>';

        gambar.innerHTML =
            '<div class="image-placeholder">⚠️</div>';
            if (thumbnails) {
    thumbnails.replaceChildren();
}

        tombolKeranjang.disabled = true;
        tombolKeranjang.textContent = 'TIDAK TERSEDIA';
    }

    // Menambahkan produk ke keranjang.
    async function tambahKeKeranjang() {
        if (!produkSiap || !idVarianTerpilih) return;

        const nilaiJumlah = Number(jumlah.value);

        if (
            !Number.isInteger(nilaiJumlah) ||
            nilaiJumlah < 1 ||
            nilaiJumlah > stokTersedia
        ) {
            window.sportshopNotifications.toast('Jumlah produk tidak valid atau melebihi stok varian.');
            jumlah.value = 1;
            return;
        }

        const selesaiLoading = window.sportshopLoading.button(
            tombolKeranjang,
            'Menambahkan ke keranjang...'
        );
        let berhasil = false;

        try {
            const hasil = await ambilJSON(
                '../../api/keranjang/tambah.php',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        id_produk: Number(idProduk),
                        id_varian: idVarianTerpilih,
                        jumlah: nilaiJumlah
                    })
                }
            );

            document.dispatchEvent(new CustomEvent('sportshop:cart-updated'));
            document.dispatchEvent(new CustomEvent('sportshop:toast', {
                detail: {
                    message: hasil.pesan ||
                        'Produk berhasil ditambahkan ke keranjang.',
                    status: 'success'
                }
            }));
            berhasil = true;

        } catch (error) {
            console.error('Gagal menambahkan keranjang:', error);
            window.sportshopNotifications.toast(error.message);
        } finally {
            await selesaiLoading();
            if (berhasil) tombolKeranjang.textContent = 'ADDED TO BAG';
        }
    }

    // Menambahkan produk ke wishlist.
    async function tambahKeFavorit() {
        if (!idProduk || tombolFavorit.disabled) return;

        let berhasil = false;
        tombolFavorit.disabled = true;
        tombolFavorit.classList.add('is-loading');
        tombolFavorit.setAttribute('aria-busy', 'true');

        try {
            const hasil = await ambilJSON(
                '../../api/wishlist/tambah.php',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        id_produk: Number(idProduk)
                    })
                }
            );

            document.dispatchEvent(new CustomEvent('sportshop:toast', {
                detail: {
                    message: hasil.pesan ||
                        'Produk berhasil ditambahkan ke wishlist.',
                    status: 'success'
                }
            }));
            berhasil = true;
        } catch (error) {
            console.error('Gagal menambahkan wishlist:', error);
            window.sportshopNotifications.toast(error.message);
        } finally {
            tombolFavorit.classList.remove('is-loading');
            tombolFavorit.removeAttribute('aria-busy');

            if (berhasil) {
                tombolFavorit.classList.add('is-favorite');
                tombolFavorit.setAttribute('aria-pressed', 'true');
                tombolFavorit.setAttribute(
                    'aria-label',
                    'Produk sudah ada di wishlist'
                );
            } else {
                tombolFavorit.disabled = false;
            }
        }
    }

    // Klik pilihan ukuran / varian.
    variantOptions.addEventListener('click', event => {
        const tombol = event.target.closest('.variant-button');

        if (!tombol || tombol.disabled) return;

        perbaruiStokVarian(tombol);
    });

    function bukaFotoUkuranPenuh() {
        const foto = gambar.querySelector('img');
        if (!foto || !imageViewer || !imageViewerImage) return;

        imageViewerImage.src = foto.src;
        imageViewerImage.alt = foto.alt;
        imageViewer.showModal();
    }

    gambar.addEventListener('click', bukaFotoUkuranPenuh);
    gambar.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            bukaFotoUkuranPenuh();
        }
    });

    imageViewerClose?.addEventListener('click', () => imageViewer.close());

    tombolKeranjang.addEventListener(
        'click',
        tambahKeKeranjang
    );

    tombolFavorit.addEventListener(
        'click',
        tambahKeFavorit
    );

    // Validasi jumlah pembelian.
    jumlah.addEventListener('change', () => {
        let nilai = Number(jumlah.value) || 1;

        nilai = Math.max(
            1,
            Math.min(nilai, stokTersedia)
        );

        jumlah.value = nilai;
    });

    // Mulai memuat produk.
    muatDetail();
});
