const API_RIWAYAT = '../../api/kasir/daftar-riwayat.php';
const API_PRODUK = '../../api/kasir/daftar-produk.php';

const daftarProduk = document.getElementById('daftarProduk');
const daftarKeranjang = document.getElementById('daftarKeranjang');
const cariProduk = document.getElementById('cariProduk');

const totalBelanja = document.getElementById('totalBelanja');
const uangDiterima = document.getElementById('uangDiterima');
const kembalian = document.getElementById('kembalian');

let produkTersedia = [];
let keranjang = [];

function rupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka || 0));
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, karakter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[karakter]);
}

async function muatProduk(keyword = '') {
    daftarProduk.innerHTML = `
        <tr><td colspan="5">Memuat produk...</td></tr>
    `;

    try {
        const response = await fetch(
            `${API_PRODUK}?cari=${encodeURIComponent(keyword)}`,
            { credentials: 'same-origin' }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil produk.');
        }

        produkTersedia = hasil.data.items;
        tampilkanProduk();

    } catch (error) {
        daftarProduk.innerHTML = `
            <tr><td colspan="5">${escapeHTML(error.message)}</td></tr>
        `;
    }
}

function tampilkanProduk() {
    if (produkTersedia.length === 0) {
        daftarProduk.innerHTML = `
            <tr><td colspan="5">Produk tidak ditemukan.</td></tr>
        `;
        return;
    }

    daftarProduk.innerHTML = produkTersedia.map(produk => `
        <tr>
            <td>#${produk.id_produk}</td>
            <td>${escapeHTML(produk.nama_produk)}</td>
            <td>
                ${rupiah(produk.harga_setelah_diskon)}
                ${Number(produk.diskon_aktif) > 0
                    ? `<small>Diskon ${produk.diskon_aktif}%</small>`
                    : ''}
            </td>
            <td>${produk.stok}</td>
            <td>
                <button
                    type="button"
                    class="cashier-button"
                    data-pilih="${produk.id_produk}"
                    ${Number(produk.stok) <= 0 ? 'disabled' : ''}
                >Pilih</button>
            </td>
        </tr>
    `).join('');
}

function tambahKeranjang(id) {
    const produk = produkTersedia.find(
        item => Number(item.id_produk) === Number(id)
    );

    if (!produk || Number(produk.stok) <= 0) return;

    const item = keranjang.find(
        item => Number(item.id_produk) === Number(id)
    );

    if (item) {
        if (item.jumlah >= Number(produk.stok)) {
            window.sportshopNotifications.toast('Jumlah melebihi stok tersedia.');
            return;
        }
        item.jumlah++;
    } else {
        keranjang.push({
            id_produk: Number(produk.id_produk),
            nama_produk: produk.nama_produk,
            harga: Number(produk.harga_setelah_diskon),
            stok: Number(produk.stok),
            jumlah: 1
        });
    }

    tampilkanKeranjang();
}

function tampilkanKeranjang() {
    if (keranjang.length === 0) {
        daftarKeranjang.innerHTML = '<p>Keranjang masih kosong.</p>';
    } else {
        daftarKeranjang.innerHTML = keranjang.map(item => `
            <div class="receipt-line">
                <span>
                    ${escapeHTML(item.nama_produk)}<br>
                    ${item.jumlah} × ${rupiah(item.harga)}
                </span>
                <strong>${rupiah(item.harga * item.jumlah)}</strong>
                <button type="button" data-kurang="${item.id_produk}">−</button>
                <button type="button" data-tambah="${item.id_produk}">+</button>
                <button type="button" data-hapus="${item.id_produk}">Hapus</button>
            </div>
        `).join('');
    }

    const total = keranjang.reduce(
        (jumlah, item) => jumlah + item.harga * item.jumlah, 0
    );

    totalBelanja.textContent = rupiah(total);
    hitungKembalian();
}

function hitungKembalian() {
    const total = keranjang.reduce(
        (jumlah, item) => jumlah + item.harga * item.jumlah, 0
    );

    const kembali = Math.max(0, Number(uangDiterima.value || 0) - total);
    kembalian.textContent = rupiah(kembali);
}


const daftarRiwayat = document.getElementById('daftarRiwayat');

async function muatRiwayat() {
    daftarRiwayat.innerHTML = `
        <tr><td colspan="6">Memuat riwayat...</td></tr>
    `;

    try {
        const response = await fetch(API_RIWAYAT, {
            credentials: 'same-origin'
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat riwayat.');
        }

        const items = hasil.data.items;

        if (items.length === 0) {
            daftarRiwayat.innerHTML = `
                <tr><td colspan="6">Belum ada transaksi offline.</td></tr>
            `;
            return;
        }

        daftarRiwayat.innerHTML = items.map(item => `
            <tr>
                <td>${escapeHTML(item.kode_transaksi)}</td>
                <td>${escapeHTML(item.tanggal)}</td>
                <td>${escapeHTML(item.nama_kasir || '-')}</td>
                <td>${escapeHTML(item.metode || '-').toUpperCase()}</td>
                <td>${rupiah(item.total)}</td>
                <td>
                    <a href="detail.transaksi.html?id=${item.id_transaksi}">
                        Lihat
                    </a>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        daftarRiwayat.innerHTML = `
            <tr><td colspan="6">${escapeHTML(error.message)}</td></tr>
        `;
    }
}


daftarProduk.addEventListener('click', event => {
    const tombol = event.target.closest('[data-pilih]');
    if (tombol) tambahKeranjang(tombol.dataset.pilih);
});

daftarKeranjang.addEventListener('click', event => {
    const target = event.target;
    const id = Number(
        target.dataset.tambah ||
        target.dataset.kurang ||
        target.dataset.hapus
    );

    if (!id) return;

    const item = keranjang.find(
        produk => produk.id_produk === id
    );

    if (!item) return;

    if (target.dataset.tambah) {
        if (item.jumlah < item.stok) item.jumlah++;
        else window.sportshopNotifications.toast('Jumlah melebihi stok tersedia.');
    }

    if (target.dataset.kurang) {
        item.jumlah--;
        if (item.jumlah <= 0) {
            keranjang = keranjang.filter(
                produk => produk.id_produk !== id
            );
        }
    }

    if (target.dataset.hapus) {
        keranjang = keranjang.filter(
            produk => produk.id_produk !== id
        );
    }

    tampilkanKeranjang();
});

cariProduk.addEventListener('input', () => {
    clearTimeout(window.timerCari);
    window.timerCari = setTimeout(() => {
        muatProduk(cariProduk.value.trim());
    }, 300);
});

uangDiterima.addEventListener('input', hitungKembalian);


document.getElementById('btnBayar').addEventListener('click', async () => {
    if (keranjang.length === 0) {
        window.sportshopNotifications.toast('Keranjang masih kosong.');
        return;
    }

    const metode = document.getElementById('paymentMethod').value;
    const nominal = Number(uangDiterima.value || 0);

    const total = keranjang.reduce(
        (jumlah, item) => jumlah + item.harga * item.jumlah, 0
    );

    if (metode === 'tunai' && nominal < total) {
        window.sportshopNotifications.toast('Uang diterima masih kurang.');
        return;
    }

    if (!await window.sportshopNotifications.confirm(
        'Selesaikan transaksi ini?',
        { confirmText: 'Selesaikan transaksi' }
    )) return;

    const tombol = document.getElementById('btnBayar');
    const selesaiTombol = window.sportshopLoading.button(
        tombol,
        'Memproses transaksi...'
    );
    const selesaiOverlay = window.sportshopLoading.overlay(
        'Transaksi sedang diproses...'
    );

    try {
        const response = await fetch(
            '../../api/kasir/simpan-transaksi.php',
            {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    items: keranjang.map(item => ({
                        id_produk: item.id_produk,
                        jumlah: item.jumlah
                    })),
                    metode: metode,
                    uang_diterima: nominal
                })
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Transaksi gagal.');
        }

        window.sportshopNotifications.toast(
            `Transaksi berhasil!\n` +
            `Kode: ${hasil.data.kode_transaksi}\n` +
            `Total: ${rupiah(hasil.data.total)}\n` +
            `Kembalian: ${rupiah(hasil.data.kembalian)}`
        );

        keranjang = [];
        uangDiterima.value = '';

        tampilkanKeranjang();
        await muatProduk(cariProduk.value.trim());
        await muatRiwayat();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await Promise.all([selesaiTombol(), selesaiOverlay()]);
    }
});

muatProduk();
muatRiwayat();