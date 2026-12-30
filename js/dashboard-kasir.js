const API_DASHBOARD = '../../api/kasir/dashboard.php';

const formatRupiah = angka =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka || 0));

async function muatDashboardKasir() {
    try {
        const response = await fetch(API_DASHBOARD, {
            credentials: 'same-origin'
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat dashboard.');
        }

        const { statistik, transaksi_terbaru } = hasil.data;

        document.getElementById('totalTransaksi').textContent =
            statistik.total_transaksi;

        document.getElementById('totalPenjualan').textContent =
            formatRupiah(statistik.total_penjualan);

        document.getElementById('rataRata').textContent =
            formatRupiah(statistik.rata_rata);

        const tbody = document.getElementById('transaksiTerbaru');

        if (!transaksi_terbaru.length) {
            tbody.innerHTML = `
                <tr><td colspan="6">Belum ada transaksi offline.</td></tr>
            `;
            return;
        }

        tbody.innerHTML = transaksi_terbaru.map(item => `
            <tr>
                <td>${item.kode_transaksi}</td>
                <td>${item.tanggal}</td>
                <td>${item.nama_kasir || '-'}</td>
                <td>${item.metode || '-'}</td>
                <td>${formatRupiah(item.total)}</td>
                <td>${item.status_pembayaran || '-'}</td>
            </tr>
        `).join('');

    } catch (error) {
        console.error(error);
        document.getElementById('totalTransaksi').textContent =
            'Gagal memuat data';
        document.getElementById('totalPenjualan').textContent =
            'Gagal memuat data';
        document.getElementById('rataRata').textContent =
            'Gagal memuat data';
        document.getElementById('transaksiTerbaru').innerHTML = `
            <tr><td colspan="6">${error.message}</td></tr>
        `;
    }
}

muatDashboardKasir();
