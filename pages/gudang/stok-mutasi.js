const API = '../../api/gudang/';

const form = document.getElementById('mutasiForm');
const produkSelect = document.getElementById('produk');
const jenisSelect = document.getElementById('jenis');
const jumlahInput = document.getElementById('jumlah');
const tanggalInput = document.getElementById('tanggal');
const keteranganInput = document.getElementById('keterangan');

const stokTable = document.getElementById('stokTable');
const riwayatTable = document.getElementById('riwayatTable');

let daftarProduk = [];

async function ambilJSON(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options
    });

    const hasil = await response.json();

    if (!response.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || 'Terjadi kesalahan.');
    }

    return hasil;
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

function formatTanggal(tanggal) {
    if (!tanggal) return '-';

    const bagian = tanggal.split('-');
    return `${bagian[2]}/${bagian[1]}/${bagian[0]}`;
}

function aturTanggalDefault() {
    const sekarang = new Date();
    const lokal = new Date(
        sekarang.getTime() - sekarang.getTimezoneOffset() * 60000
    );

    tanggalInput.value = lokal.toISOString().slice(0, 10);
}

// Memuat produk dan stok dari database
async function muatStok() {
    const hasil = await ambilJSON(API + 'daftar-stok.php');

    daftarProduk = hasil.data.items || [];

    produkSelect.innerHTML =
        '<option value="">Pilih produk</option>';

    daftarProduk.forEach(produk => {
        const option = document.createElement('option');
        option.value = produk.id_produk;
        option.textContent = produk.nama_produk;
        produkSelect.appendChild(option);
    });

    if (daftarProduk.length === 0) {
        stokTable.innerHTML =
            '<tr><td colspan="4">Belum ada produk.</td></tr>';
        return;
    }

    stokTable.innerHTML = daftarProduk.map(produk => `
        <tr>
            <td>${aman(produk.nama_produk)}</td>
            <td>${aman(produk.kategori)}</td>
            <td>${produk.stok}</td>
            <td>-</td>
        </tr>
    `).join('');
}

// Memuat riwayat mutasi dari database
async function muatRiwayat() {
    const hasil = await ambilJSON(API + 'riwayat-mutasi.php');
    const items = hasil.data.items || [];

    if (items.length === 0) {
        riwayatTable.innerHTML =
            '<tr><td colspan="5">Belum ada riwayat mutasi.</td></tr>';
        return;
    }

    riwayatTable.innerHTML = items.map(item => `
        <tr>
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${aman(item.nama_produk)}</td>
            <td>${aman(item.jenis_mutasi)}</td>
            <td>${Number(item.jumlah) > 0 ? '+' : ''}${Number(item.jumlah)}</td>
            <td>${aman(item.petugas)}</td>
        </tr>
    `).join('');
}

// Memuat seluruh data halaman
async function muatHalaman() {
    try {
        await Promise.all([
            muatStok(),
            muatRiwayat()
        ]);
    } catch (error) {
        window.sportshopNotifications.toast(error.message);

        if (produkSelect.options[0]?.textContent.startsWith('Memuat')) {
            produkSelect.innerHTML =
                '<option value="">Produk gagal dimuat.</option>';
        }
        if (stokTable.textContent.includes('Memuat')) {
            stokTable.innerHTML =
                `<tr><td colspan="4">${aman(error.message)}</td></tr>`;
        }
        if (riwayatTable.textContent.includes('Memuat')) {
            riwayatTable.innerHTML =
                `<tr><td colspan="5">${aman(error.message)}</td></tr>`;
        }

        if (
            error.message.toLowerCase().includes('login') ||
            error.message.toLowerCase().includes('sesi')
        ) {
            location.href = '../../login.html';
        }
    }
}

// Lokasi belum digunakan karena database belum mendukung
jenisSelect.addEventListener('change', () => {
    if (jenisSelect.value === 'Antar lokasi') {
        window.sportshopNotifications.toast('Mutasi antar lokasi belum tersedia.');
        jenisSelect.value = '';
    }
});

// Simpan mutasi
form.addEventListener('submit', async event => {
    event.preventDefault();

    const tombol = form.querySelector('button[type="submit"]');

    const data = {
        id_produk: Number(produkSelect.value),
        jenis: jenisSelect.value.toLowerCase(),
        jumlah: Number(jumlahInput.value),
        tanggal: tanggalInput.value,
        keterangan: keteranganInput.value.trim()
    };

    if (!data.id_produk || !data.jumlah || !data.tanggal) {
        window.sportshopNotifications.toast('Lengkapi data mutasi terlebih dahulu.');
        return;
    }

    if (!['masuk', 'keluar'].includes(data.jenis)) {
        window.sportshopNotifications.toast('Pilih jenis mutasi yang tersedia.');
        return;
    }

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Menyimpan mutasi stok...'
    );
    try {
        const hasil = await ambilJSON(API + 'simpan-mutasi.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        window.sportshopNotifications.toast(hasil.pesan);

        form.reset();
        aturTanggalDefault();

        await muatHalaman();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
    }
});

aturTanggalDefault();
muatHalaman();
