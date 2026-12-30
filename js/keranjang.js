const API_CART = '../../api/keranjang/';
const BASE_URL = '../../';

const cartItems = document.getElementById('cartItems');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartTotal = document.getElementById('cartTotal');
const checkoutButton = document.getElementById('checkoutButton');

let daftarItem = [];
let itemTerpilih = new Set();
let pilihanSudahDiinisialisasi = false;

function rupiah(angka) {
    return 'Rp' + Number(angka || 0).toLocaleString('id-ID');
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

function gambarProduk(gambar) {
    if (!gambar) return '';

    if (/^https?:\/\//i.test(gambar)) {
        return gambar;
    }

    const namaFile = gambar.replace(/^\/+/, '');

    return namaFile.startsWith('uploads/')
        ? BASE_URL + namaFile
        : BASE_URL + 'uploads/products/' + namaFile;
}

async function requestAPI(file, options = {}) {
    const response = await fetch(API_CART + file, {
        credentials: 'same-origin',
        ...options
    });

    const result = await response.json();

    if (!response.ok || !result.sukses) {
        throw new Error(result.pesan || 'Permintaan gagal.');
    }

    return result;
}

async function tampilkanKeranjang() {
    cartItems.innerHTML = '<p>Memuat keranjang...</p>';

    try {
        const result = await requestAPI('list.php');
        const items = result.data.items || [];

        // Pertahankan pilihan checkbox ketika jumlah diperbarui.

        const pilihanSebelumnya = new Set(itemTerpilih);
daftarItem = items;

if (!pilihanSudahDiinisialisasi) {
    itemTerpilih = new Set(
        items.map(item => Number(item.id_keranjang))
    );
    pilihanSudahDiinisialisasi = true;
} else {
    itemTerpilih = new Set(
        items
            .filter(item =>
                pilihanSebelumnya.has(Number(item.id_keranjang))
            )
            .map(item => Number(item.id_keranjang))
    );
}

        itemTerpilih = new Set(
            items
                .filter(item =>
                    pilihanSebelumnya.size === 0 ||
                    pilihanSebelumnya.has(Number(item.id_keranjang))
                )
                .map(item => Number(item.id_keranjang))
        );

        // Saat pertama kali membuka halaman, semua item dipilih.
        if (pilihanSebelumnya.size === 0 && items.length > 0) {
            itemTerpilih = new Set(
                items.map(item => Number(item.id_keranjang))
            );
        }

        if (items.length === 0) {
            cartItems.innerHTML = `
                <div class="empty-cart">
                    <h2>Keranjang masih kosong</h2>
                    <p>Yuk, temukan produk olahraga favoritmu.</p>
                    <a href="katalog.html">MULAI BELANJA</a>
                </div>
            `;

            perbaruiRingkasan();
            return;
        }

        const semuaDipilih = items.every(item =>
            itemTerpilih.has(Number(item.id_keranjang))
        );

        cartItems.innerHTML = `
            <div class="cart-select-all">
                <label>
                    <input
                        type="checkbox"
                        id="pilihSemua"
                        ${semuaDipilih ? 'checked' : ''}
                    >
                    <span>Pilih semua (${items.length} produk)</span>
                </label>
            </div>

            ${items.map(item => {
                const id = Number(item.id_keranjang);
                const hargaNormal = Number(item.harga_jual || 0);
                const harga = Number(item.harga_akhir || hargaNormal);
                const jumlah = Number(item.jumlah || 0);
                const subtotal = harga * jumlah;
                const sedangPromo = harga < hargaNormal;
                const dipilih = itemTerpilih.has(id);
                const gambar = gambarProduk(item.gambar);

                return `
                    <article class="cart-item">
                        <div class="cart-item-check">
                            <input
                                type="checkbox"
                                class="pilih-item"
                                data-id="${id}"
                                aria-label="Pilih ${aman(item.nama_produk)}"
                                ${dipilih ? 'checked' : ''}
                            >
                        </div>

                        <div class="cart-item-image">
                            ${
                                gambar
                                ? `<img src="${aman(gambar)}"
                                       alt="${aman(item.nama_produk)}">`
                                : '🏅'
                            }
                        </div>

                        <div class="cart-item-info">
                            <h3>${aman(item.nama_produk)}</h3>

                            <p>
                                ${aman(item.label_varian || 'Satu Ukuran')}
                            </p>

                            <p>
                                ${rupiah(harga)}
                                ${sedangPromo
                                    ? `<span class="old-price">${rupiah(hargaNormal)}</span>`
                                    : ''}
                            </p>

                            <p>Stok: ${Number(item.stok)}</p>

                            <div class="cart-quantity">
                                <button
                                    type="button"
                                    data-action="kurang"
                                    data-id="${id}"
                                    ${jumlah <= 1 ? 'disabled' : ''}
                                >−</button>

                                <span>${jumlah}</span>

                                <button
                                    type="button"
                                    data-action="tambah"
                                    data-id="${id}"
                                    ${jumlah >= Number(item.stok) ? 'disabled' : ''}
                                >+</button>
                            </div>
                        </div>

                        <div class="cart-item-right">
                            <strong>${rupiah(subtotal)}</strong>
                            <button
                                class="remove-cart"
                                type="button"
                                data-action="hapus"
                                data-id="${id}"
                            >
                                Remove
                            </button>
                        </div>
                    </article>
                `;
            }).join('')}
        `;

        perbaruiRingkasan();

    } catch (error) {
        cartItems.innerHTML = `
            <p class="empty-promo">
                Gagal memuat keranjang: ${aman(error.message)}
            </p>
        `;
    }
}

function perbaruiRingkasan() {
    const terpilih = daftarItem.filter(item =>
        itemTerpilih.has(Number(item.id_keranjang))
    );

    const subtotal = terpilih.reduce((total, item) => {
        return total +
            (Number(item.harga_akhir) * Number(item.jumlah));
    }, 0);

    cartSubtotal.textContent = rupiah(subtotal);
    cartTotal.textContent = rupiah(subtotal);

    checkoutButton.classList.toggle(
        'checkout-disabled',
        terpilih.length === 0
    );

    checkoutButton.setAttribute(
        'aria-disabled',
        terpilih.length === 0 ? 'true' : 'false'
    );

    checkoutButton.textContent = terpilih.length > 0
        ? `PROCEED TO CHECKOUT (${terpilih.length})`
        : 'PILIH PRODUK DULU';
}

// Event checkbox dan tombol keranjang.
cartItems.addEventListener('change', event => {
    if (event.target.id === 'pilihSemua') {
        if (event.target.checked) {
            itemTerpilih = new Set(
                daftarItem.map(item => Number(item.id_keranjang))
            );
        } else {
            itemTerpilih.clear();
        }

        cartItems.querySelectorAll('.pilih-item').forEach(checkbox => {
            checkbox.checked = event.target.checked;
        });

        perbaruiRingkasan();
        return;
    }

    if (event.target.classList.contains('pilih-item')) {
        const id = Number(event.target.dataset.id);

        if (event.target.checked) {
            itemTerpilih.add(id);
        } else {
            itemTerpilih.delete(id);
        }

        const pilihSemua = document.getElementById('pilihSemua');

        if (pilihSemua) {
            pilihSemua.checked = daftarItem.length > 0 &&
                daftarItem.every(item =>
                    itemTerpilih.has(Number(item.id_keranjang))
                );
        }

        perbaruiRingkasan();
    }
});

cartItems.addEventListener('click', async event => {
    const tombol = event.target.closest('button[data-action]');
    if (!tombol) return;

    const id = Number(tombol.dataset.id);
    const aksi = tombol.dataset.action;

    if (aksi === 'hapus') {
        await hapusItem(id, tombol);
        return;
    }

    const item = daftarItem.find(
        data => Number(data.id_keranjang) === id
    );

    if (!item) return;

    let jumlahBaru = Number(item.jumlah);

    if (aksi === 'tambah') jumlahBaru++;
    if (aksi === 'kurang') jumlahBaru--;

    if (jumlahBaru < 1 || jumlahBaru > Number(item.stok)) return;

    await ubahJumlah(id, jumlahBaru, tombol);
});

async function ubahJumlah(idKeranjang, jumlah, tombol) {
    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Memperbarui jumlah...'
    );
    try {
        await requestAPI('ubah.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_keranjang: idKeranjang,
                jumlah: jumlah
            })
        });

        document.dispatchEvent(new CustomEvent('sportshop:cart-updated'));
        await tampilkanKeranjang();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
    }
}

async function hapusItem(idKeranjang, tombol) {
    if (!await window.sportshopNotifications.confirm(
        'Hapus produk ini dari keranjang?',
        { danger: true, confirmText: 'Hapus dari keranjang' }
    )) return;

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Menghapus produk...'
    );
    try {
        await requestAPI('hapus.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_keranjang: idKeranjang
            })
        });

        itemTerpilih.delete(Number(idKeranjang));
        document.dispatchEvent(new CustomEvent('sportshop:cart-updated'));
        document.dispatchEvent(new CustomEvent('sportshop:toast', {
            detail: {
                message: 'Produk berhasil dihapus dari keranjang.',
                status: 'success'
            }
        }));
        await tampilkanKeranjang();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
    }
}

checkoutButton.addEventListener('click', event => {
    event.preventDefault();

    const ids = daftarItem
        .filter(item => itemTerpilih.has(Number(item.id_keranjang)))
        .map(item => Number(item.id_keranjang));

    if (ids.length === 0) {
        window.sportshopNotifications.toast('Pilih minimal satu produk untuk checkout.');
        return;
    }

    const parameter = encodeURIComponent(ids.join(','));

    window.location.href = `checkout.html?items=${parameter}`;
});

tampilkanKeranjang();
