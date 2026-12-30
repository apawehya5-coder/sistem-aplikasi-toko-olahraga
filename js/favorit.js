document.addEventListener('DOMContentLoaded', () => {
    const API = '../../api/wishlist/';
    const BASE = '../../';
    const grid = document.querySelector('.wishlist-grid');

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

    async function muatWishlist() {
        grid.innerHTML = '<p>Memuat produk favorit...</p>';

        try {
            const response = await fetch(API + 'list.php', {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil wishlist.');
            }

            const items = hasil.data.items || [];

            if (items.length === 0) {
                grid.innerHTML = `
                    <div class="wishlist-empty">
                        <p>Belum ada produk favorit.</p>
                        <a href="katalog.html">MULAI BELANJA</a>
                    </div>
                `;
                return;
            }

            grid.innerHTML = items.map(item => {
                const gambar = item.gambar
                    ? `${BASE}uploads/products/${encodeURIComponent(item.gambar)}`
                    : '';

                return `
                    <article class="wishlist-card">
                        <div class="wishlist-image">
                            ${gambar
                                ? `<img src="${gambar}" alt="${aman(item.nama_produk)}"
                                    onerror="this.style.display='none'">`
                                : '🏅'}
                        </div>

                        <div class="wishlist-info">
                            <h3>${aman(item.nama_produk)}</h3>
                            <div class="wishlist-price">
                                ${rupiah(item.harga_akhir)}
                            </div>

                            <div class="wishlist-actions">
                                <a href="detail-produk.html?id_produk=${item.id_produk}"
                                   class="wishlist-detail">
                                    VIEW DETAILS
                                </a>
                                <button type="button"
                                    class="wishlist-cart"
                                    data-produk="${item.id_produk}">
                                    ADD TO CART
                                </button>
                            </div>

                            <button type="button"
                                class="wishlist-remove"
                                data-wishlist="${item.id_wishlist}">
                                REMOVE FROM WISHLIST
                            </button>
                        </div>
                    </article>
                `;
            }).join('');

        } catch (error) {
            console.error(error);
            grid.innerHTML = `<p>${aman(error.message)}</p>`;
        }
    }

    grid.addEventListener('click', async event => {
        const tombolHapus = event.target.closest('.wishlist-remove');
        const tombolKeranjang = event.target.closest('.wishlist-cart');

        if (tombolHapus) {
            if (!await window.sportshopNotifications.confirm(
                'Hapus produk dari wishlist?',
                { danger: true, confirmText: 'Hapus dari wishlist' }
            )) return;

            const selesaiLoading = window.sportshopLoading.button(
                tombolHapus,
                'Menghapus favorit...'
            );

            try {
                const response = await fetch(API + 'hapus.php', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        id_wishlist: Number(tombolHapus.dataset.wishlist)
                    })
                });

                const hasil = await response.json();

                if (!response.ok || !hasil.sukses) {
                    throw new Error(hasil.pesan || 'Gagal menghapus favorit.');
                }

                window.sportshopFeedback.success(tombolHapus);
                await muatWishlist();

            } catch (error) {
                window.sportshopNotifications.toast(error.message);
            } finally {
                await selesaiLoading();
            }
        }

        if (tombolKeranjang) {
            const idProduk = Number(tombolKeranjang.dataset.produk);

            const selesaiLoading = window.sportshopLoading.button(
                tombolKeranjang,
                'Menambahkan ke keranjang...'
            );

            try {
                const response = await fetch('../../api/keranjang/tambah.php', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        id_produk: idProduk,
                        jumlah: 1
                    })
                });

                const hasil = await response.json();

                if (!response.ok || !hasil.sukses) {
                    throw new Error(hasil.pesan || 'Gagal menambahkan keranjang.');
                }

                document.dispatchEvent(
                    new CustomEvent('sportshop:cart-updated')
                );
                document.dispatchEvent(new CustomEvent('sportshop:toast', {
                    detail: {
                        message: 'Produk berhasil ditambahkan ke keranjang!',
                        status: 'success'
                    }
                }));

            } catch (error) {
                window.sportshopNotifications.toast(error.message);
            } finally {
                await selesaiLoading();
            }
        }
    });

    muatWishlist();
});
