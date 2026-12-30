const API_STOK = '../../api/produk/stok-admin.php';

const tabelStok = document.getElementById('stokTableBody');
const cariProduk = document.getElementById('cariProduk');
const pesanStok = document.getElementById('pesanStok');

let timerPencarian;

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka));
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

function tampilkanStok(items) {
    if (!items || items.length === 0) {
        tabelStok.innerHTML = `
            <tr>
                <td colspan="6" class="empty-row">
                    Produk tidak ditemukan.
                </td>
            </tr>
        `;
        return;
    }

    tabelStok.innerHTML = items.map((produk, index) => {
        let kelasStatus = 'stok-tersedia';

        if (produk.status_stok === 'Menipis') {
            kelasStatus = 'stok-menipis';
        } else if (produk.status_stok === 'Habis') {
            kelasStatus = 'stok-habis';
        }

        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(produk.nama_produk)}</td>
                <td>${escapeHTML(produk.nama_kategori || '-')}</td>
                <td>${formatRupiah(produk.harga_jual)}</td>
                <td>${Number(produk.stok)}</td>
                <td>
                    <span class="stok-badge ${kelasStatus}">
                        ${escapeHTML(produk.status_stok)}
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}

async function muatStok() {
    const keyword = cariProduk.value.trim();

    tabelStok.innerHTML = `
        <tr>
            <td colspan="6" class="empty-row">
                Memuat data stok...
            </td>
        </tr>
    `;

    try {
        const response = await fetch(
            `${API_STOK}?cari=${encodeURIComponent(keyword)}`,
            {
                credentials: 'same-origin'
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil data stok.');
        }

        tampilkanStok(hasil.data.items);

        pesanStok.textContent =
            `Menampilkan ${hasil.data.total_produk} produk.`;

    } catch (error) {
        tabelStok.innerHTML = `
            <tr>
                <td colspan="6" class="empty-row">
                    Gagal memuat data stok.
                </td>
            </tr>
        `;

        pesanStok.textContent = error.message;
    }
}

cariProduk.addEventListener('input', () => {
    clearTimeout(timerPencarian);

    timerPencarian = setTimeout(() => {
        muatStok();
    }, 350);
});

// Muat pertama kali
muatStok();

// Perbarui data secara berkala setiap 10 detik
setInterval(muatStok, 10000);
