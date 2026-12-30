document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('catalogProductGrid');
    const jumlahProduk = document.getElementById('productCount');
    const filterKategori = document.getElementById('categoryFilters');
    const pencarian = document.getElementById('searchProducts');
    const pengurutan = document.getElementById('sortProducts');

    if (!grid) return;

    let semuaProduk = [];
    let kategoriAktif = 'all';
    let kataKunci = new URLSearchParams(window.location.search)
    .get('q')?.trim().toLowerCase() || '';

    const params = new URLSearchParams(window.location.search);

    const kategoriURL = params.get('category');
    const genderURL = params.get('gender') || '';
    const olahragaURL = params.get('olahraga') || params.get('sport') || '';
    const promoIdURL = params.get('promo_id') || '';
    const hanyaPromo = params.get('promo') === 'true';

    function aman(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function rupiah(nilai) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(nilai) || 0);
    }

    function hargaProduk(produk) {
        return Number(produk.harga_akhir) ||
            Number(produk.harga_jual) || 0;
    }

    function gambarProduk(namaFile) {
        if (!namaFile) return '';

        return `../../uploads/products/${encodeURIComponent(namaFile)}`;
    }

    // ====================================
    // FILTER KATEGORI
    // ====================================

    function tampilkanKategori() {
        if (!filterKategori) return;

        const daftarKategori = [
            { id: 'all', nama: 'All Products' },
            ...[...new Map(
                semuaProduk
                    .filter(p => p.id_kategori)
                    .map(p => [
                        String(p.id_kategori),
                        {
                            id: String(p.id_kategori),
                            nama: p.nama_kategori || 'Kategori'
                        }
                    ])
            ).values()]
        ];

        filterKategori.innerHTML = daftarKategori.map(kategori => `
            <label class="filter-option">
                <input
                    type="radio"
                    name="category"
                    value="${aman(kategori.id)}"
                    ${String(kategoriAktif) === String(kategori.id) ? 'checked' : ''}
                >
                ${aman(kategori.nama)}
            </label>
        `).join('');

        filterKategori.querySelectorAll('input[name="category"]')
            .forEach(input => {
                input.addEventListener('change', () => {
                    kategoriAktif = input.value;
                    tampilkanProduk();
                });
            });
    }

    // ====================================
    // TAMPILKAN PRODUK
    // ====================================

    function tampilkanProduk() {
        let hasil = [...semuaProduk];

        if (kategoriAktif !== 'all') {
            hasil = hasil.filter(produk =>
                String(produk.id_kategori) === String(kategoriAktif)
            );
        }

        if (kataKunci) {
            hasil = hasil.filter(produk =>
                String(produk.nama_produk)
                    .toLowerCase()
                    .includes(kataKunci)
            );
        }

        if (hanyaPromo) {
            hasil = hasil.filter(produk =>
                hargaProduk(produk) < Number(produk.harga_jual)
            );
        }

        const urutan = pengurutan?.value || 'default';

        if (urutan === 'low') {
            hasil.sort((a, b) =>
                hargaProduk(a) - hargaProduk(b)
            );
        } else if (urutan === 'high') {
            hasil.sort((a, b) =>
                hargaProduk(b) - hargaProduk(a)
            );
        } else if (urutan === 'name') {
            hasil.sort((a, b) =>
                String(a.nama_produk).localeCompare(String(b.nama_produk))
            );
        }

        if (jumlahProduk) {
            jumlahProduk.textContent =
                `${hasil.length} produk ditemukan`;
        }

        if (hasil.length === 0) {
            grid.innerHTML = '<p>Produk tidak ditemukan.</p>';
            return;
        }

        grid.innerHTML = hasil.map(produk => {
            const harga = Number(produk.harga_jual) || 0;
            const hargaTampil = hargaProduk(produk);
            const sedangPromo = hargaTampil < harga;
            const produkBaru = Number(produk.is_new) === 1;
            const gambar = gambarProduk(produk.gambar);

            return `
                <article class="product-card">
                    <a href="detail-produk.html?id_produk=${encodeURIComponent(produk.id_produk)}">

                        <div class="product-image">

                            ${
                                gambar
                                    ? `<img src="${gambar}" alt="${aman(produk.nama_produk)}">`
                                    : '<div class="product-placeholder">🏅</div>'
                            }

                            <div class="product-badges">
                                ${
                                    produkBaru
                                        ? '<span class="product-badge product-badge-new">NEW</span>'
                                        : ''
                                }

                                ${
                                    sedangPromo
                                        ? '<span class="product-badge product-badge-sale">SALE</span>'
                                        : ''
                                }
                            </div>

                        </div>

                        <h3 class="product-name">
                            ${aman(produk.nama_produk)}
                        </h3>

                    </a>

                    <p class="product-price">
                        ${rupiah(hargaTampil)}

                        ${
                            sedangPromo
                                ? `<span class="old-price">${rupiah(harga)}</span>`
                                : ''
                        }
                    </p>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('.product-image img').forEach(img => {
            img.addEventListener('error', () => {
                const placeholder = document.createElement('div');
                placeholder.className = 'product-placeholder';
                placeholder.textContent = '🏅';
                img.replaceWith(placeholder);
            });
        });
    }

    // ====================================
    // MEMUAT KATALOG DARI API
    // ====================================

    async function muatKatalog() {
        try {
            const apiURL = new URL(
                '../../api/produk/katalog-publik.php',
                window.location.href
            );

            if (genderURL) {
                apiURL.searchParams.set('gender', genderURL);
            }

            if (olahragaURL) {
                apiURL.searchParams.set('olahraga', olahragaURL);
            }

            if (promoIdURL) {
                apiURL.searchParams.set('promo_id', promoIdURL);
            }

            const response = await fetch(apiURL);
            const hasil = await response.json();

            if (
                !response.ok ||
                !hasil.sukses ||
                !Array.isArray(hasil.data)
            ) {
                throw new Error(
                    hasil.pesan || 'Gagal mengambil produk.'
                );
            }

            semuaProduk = hasil.data;

            // Filter kategori dari URL.
            if (kategoriURL) {
                const kategoriCocok = semuaProduk.find(produk =>
                    String(produk.nama_kategori).toLowerCase() ===
                    kategoriURL.toLowerCase()
                );

                if (kategoriCocok) {
                    kategoriAktif = String(kategoriCocok.id_kategori);
                }
            }

            tampilkanKategori();

            if (kategoriURL && kategoriAktif === 'all') {
                const kategoriRadio =
                    filterKategori?.querySelectorAll('input');

                kategoriRadio?.forEach(input => {
                    if (
                        input.value !== 'all' &&
                        semuaProduk.some(produk =>
                            String(produk.id_kategori) === input.value &&
                            String(produk.nama_kategori)
                                .toLowerCase()
                                .includes(kategoriURL.toLowerCase())
                        )
                    ) {
                        kategoriAktif = input.value;
                        input.checked = true;
                    }
                });
            }

            tampilkanProduk();

        } catch (error) {
            console.error('Katalog gagal dimuat:', error);

            grid.innerHTML =
                '<p>Gagal memuat produk. Periksa koneksi server.</p>';

            if (jumlahProduk) {
                jumlahProduk.textContent =
                    'Produk tidak dapat dimuat';
            }
        }
    }

    // ====================================
    // PENCARIAN
    // ====================================

    pencarian?.addEventListener('input', () => {
        kataKunci = pencarian.value.trim().toLowerCase();
        tampilkanProduk();
    });

    if (pencarian) {
    pencarian.value = kataKunci;
}

    // ====================================
    // PENGURUTAN
    // ====================================

    pengurutan?.addEventListener('change', tampilkanProduk);

    // ====================================
    // JALANKAN
    // ====================================

    muatKatalog();
});
