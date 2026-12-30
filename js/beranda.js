document.addEventListener('DOMContentLoaded', () => {
    const wadahProduk = document.getElementById('produkTerbaru');
    const wadahPromo = document.getElementById('promoContainer');

    if (!wadahProduk) return;

    const formatRupiah = (angka) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    };

    const escapeHTML = (teks) => {
        return String(teks ?? '').replace(/[&<>"']/g, (karakter) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    };

    const formatTanggal = (tanggal) => {
        if (!tanggal) return '-';

        return new Date(tanggal + 'T00:00:00').toLocaleDateString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    async function muatProduk() {
        try {
            const response = await fetch('../../api/produk/katalog-publik.php');
            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil produk.');
            }

            const produk = hasil.data
                .filter(item => Number(item.is_new) === 1)
                .slice(0, 4);

            if (produk.length === 0) {
                wadahProduk.innerHTML = '<p>Belum ada produk baru.</p>';
                return;
            }

            wadahProduk.innerHTML = produk.map((item) => {
                const harga = Number(item.harga_jual) || 0;
                const hargaTampil = Number(item.harga_akhir) || harga;
                const sedangPromo = hargaTampil < harga;
                const produkBaru = Number(item.is_new) === 1;

                const gambar = item.gambar
                    ? `../../uploads/products/${encodeURIComponent(item.gambar)}`
                    : '';

                return `
                    <article class="product-card">
                        <a href="detail-produk.html?id_produk=${encodeURIComponent(item.id_produk)}">
                            <div class="product-image">
                                ${
                                    gambar
                                        ? `<img src="${gambar}" alt="${escapeHTML(item.nama_produk)}"
                                             onerror="this.outerHTML='<div class=&quot;product-placeholder&quot;>🏅</div>'">`
                                        : '<div class="product-placeholder">🏅</div>'
                                }

                                <div class="product-badges">
                                    ${produkBaru ? '<span class="product-badge product-badge-new">NEW</span>' : ''}
                                    ${sedangPromo ? '<span class="product-badge product-badge-sale">SALE</span>' : ''}
                                </div>
                            </div>

                            <h3 class="product-name">${escapeHTML(item.nama_produk)}</h3>
                        </a>

                        <p class="product-price">
                            ${formatRupiah(hargaTampil)}
                            ${sedangPromo ? `<span class="old-price">${formatRupiah(harga)}</span>` : ''}
                        </p>
                    </article>
                `;
            }).join('');

        } catch (error) {
            console.error('Gagal memuat produk:', error);
            wadahProduk.innerHTML =
                '<p>Produk belum dapat dimuat. Silakan coba lagi.</p>';
        }
    }

    async function muatPromoSpesial() {
        if (!wadahPromo) return;

        try {
            const response = await fetch('../../api/promo/aktif-publik.php', {
                cache: 'no-store'
            });
            const hasil = await response.json();

            if (!response.ok || !hasil.sukses || !Array.isArray(hasil.data.items)) {
                throw new Error(hasil.pesan || 'Gagal mengambil promo aktif.');
            }

            if (hasil.data.items.length === 0) {
                wadahPromo.innerHTML =
                    '<p class="empty-promo">Belum ada promo aktif saat ini.</p>';
                return;
            }

            wadahPromo.innerHTML = hasil.data.items.map(promo => {
                const deskripsi = promo.deskripsi_promo
                    ? `<p>${escapeHTML(promo.deskripsi_promo)}</p>`
                    : '';
                const href = `katalog.html?promo=true&promo_id=${encodeURIComponent(promo.id_promo)}`;
                const diskon = Number(promo.diskon).toLocaleString('id-ID');

                return `
                    <a class="promo-card" href="${href}">
                        <span class="promo-discount">${escapeHTML(diskon)}% OFF</span>
                        <h3>${escapeHTML(promo.nama_promo)}</h3>
                        ${deskripsi}
                        <p class="promo-target">Cakupan: ${escapeHTML(promo.nama_target)}</p>
                        <small>Berlaku sampai ${formatTanggal(promo.tanggal_selesai)}</small>
                    </a>
                `;
            }).join('');
        } catch (error) {
            console.error('Gagal memuat promo aktif:', error);
            wadahPromo.innerHTML =
                '<p class="empty-promo">Promo belum dapat dimuat. Silakan coba lagi.</p>';
        }
    }

    muatProduk();
    muatPromoSpesial();
});
