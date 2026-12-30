const API_DETAIL = '../../api/kasir/detail-transaksi.php';

function rupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka || 0));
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

async function muatDetail() {
    const id = new URLSearchParams(location.search).get('id');

    if (!id || !/^\d+$/.test(id)) {
        window.sportshopNotifications.toast('ID transaksi tidak valid.');
        return;
    }

    try {
        const response = await fetch(
            `${API_DETAIL}?id=${encodeURIComponent(id)}`,
            { credentials: 'same-origin' }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil detail.');
        }

        const t = hasil.data.transaksi;

        document.getElementById('kodeTransaksi').textContent = t.kode_transaksi;
        document.getElementById('tanggalTransaksi').textContent = t.tanggal;
        document.getElementById('namaKasir').textContent = t.nama_kasir || '-';
        document.getElementById('metodePembayaran').textContent =
            (t.metode || '-').toUpperCase();
        document.getElementById('statusTransaksi').textContent =
            (t.status_pembayaran || t.status_transaksi).toUpperCase();
        document.getElementById('totalPembayaran').textContent =
            rupiah(t.total);

        const tbody = document.getElementById('detailProduk');

        if (hasil.data.items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4">Tidak ada detail produk.</td></tr>';
            return;
        }

        tbody.innerHTML = hasil.data.items.map(item => `
            <tr>
                <td>${aman(item.nama_produk)}</td>
                <td>${rupiah(item.harga_satuan)}</td>
                <td>${item.jumlah}</td>
                <td>${rupiah(item.subtotal)}</td>
            </tr>
        `).join('');

    } catch (error) {
        document.getElementById('kodeTransaksi').textContent = 'Gagal memuat transaksi';
        document.getElementById('detailProduk').innerHTML =
            `<tr><td colspan="4">${aman(error.message)}</td></tr>`;
    }
}

muatDetail();
