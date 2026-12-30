const API_PRODUK = '../../api/kasir/daftar-produk.php';

const tabelStok = document.getElementById('tabelStok');
const cariProduk = document.getElementById('cariProduk');
const filterStok = document.getElementById('filterStok');
const jumlahProduk = document.getElementById('jumlahProduk');
const btnRefresh = document.getElementById('btnRefresh');

let daftarProduk = [];

function rupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka || 0));
}

function escapeHTML(teks) {
    return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[karakter]);
}

async function muatStok() {
    tabelStok.innerHTML = `
        <tr><td colspan="6">Memuat data stok...</td></tr>
    `;

    try {
        const keyword = cariProduk.value.trim();

        const response = await fetch(
            `${API_PRODUK}?cari=${encodeURIComponent(keyword)}`,
            { credentials: 'same-origin' }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil stok.');
        }

        daftarProduk = hasil.data.items || [];
        tampilkanStok();

    } catch (error) {
        tabelStok.innerHTML = `
            <tr>
                <td colspan="6">${escapeHTML(error.message)}</td>
            </tr>
        `;
        jumlahProduk.textContent = 'Gagal memuat data produk.';
    }
}

function tampilkanStok() {
    const filter = filterStok.value;

    const hasilFilter = daftarProduk.filter(produk => {
        const stok = Number(produk.stok);

        if (filter === 'tersedia') return stok > 5;
        if (filter === 'menipis') return stok >= 1 && stok <= 5;
        if (filter === 'habis') return stok <= 0;

        return true;
    });

    if (hasilFilter.length === 0) {
        tabelStok.innerHTML = `
            <tr>
                <td colspan="6">Produk tidak ditemukan.</td>
            </tr>
        `;
    } else {
        tabelStok.innerHTML = hasilFilter.map(produk => {
            const stok = Number(produk.stok);

            let status = 'Tersedia';

            if (stok <= 0) status = 'Habis';
            else if (stok <= 5) status = 'Menipis';

            return `
                <tr>
                    <td>#${Number(produk.id_produk)}</td>
                    <td>${escapeHTML(produk.nama_produk)}</td>
                    <td>${escapeHTML(produk.nama_kategori || '-')}</td>
                    <td>${rupiah(produk.harga_setelah_diskon)}</td>
                    <td>${stok}</td>
                    <td>${status}</td>
                </tr>
            `;
        }).join('');
    }

    jumlahProduk.textContent =
        `Menampilkan ${hasilFilter.length} dari ${daftarProduk.length} produk.`;
}

let timerCari;

cariProduk.addEventListener('input', () => {
    clearTimeout(timerCari);

    timerCari = setTimeout(() => {
        muatStok();
    }, 300);
});

filterStok.addEventListener('change', tampilkanStok);

btnRefresh.addEventListener('click', muatStok);

muatStok();

// Perbarui data setiap 30 detik.
setInterval(muatStok, 30000);
