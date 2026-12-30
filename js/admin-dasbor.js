document.addEventListener('DOMContentLoaded', async function () {

    // Lokasi folder utama proyek
    const root = new URL('../../', window.location.href);

    const salesToday = document.getElementById('salesToday');
    const newOrders = document.getElementById('newOrders');
    const pendingReturns = document.getElementById('pendingReturns');
    const monthlyProfit = document.getElementById('monthlyProfit');
    const monthlyCashIn = document.getElementById('monthlyCashIn');
    const monthlyCashOut = document.getElementById('monthlyCashOut');
    const salesChart = document.getElementById('salesChart');

    const formatRupiah = (angka) => {
        const bagian = typeof angka === 'string'
            ? /^(-?)(\d+)(?:\.(\d+))?$/.exec(angka)
            : null;

        if (bagian) {
            const negatif = bagian[1] === '-';
            const bilangan = BigInt(bagian[2]);
            const pecahan = (bagian[3] || '').padEnd(2, '0').slice(0, 2);
            const utama = new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                maximumFractionDigits: 0
            }).format(negatif ? -bilangan : bilangan);

            return `${negatif && bilangan === 0n ? `-${utama}` : utama},${pecahan}`;
        }

        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    };

    // Pastikan elemen dashboard tersedia
    if (
        !salesToday ||
        !newOrders ||
        !pendingReturns ||
        !monthlyProfit ||
        !monthlyCashIn ||
        !monthlyCashOut ||
        !salesChart
    ) {
        console.error('Elemen dashboard tidak ditemukan.');
        return;
    }

    try {
        const response = await fetch(
            new URL('api/stats/dashboard.php', root),
            {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-store'
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil statistik.');
        }

        const data = hasil.data;

        // KARTU STATISTIK
        salesToday.textContent =
            formatRupiah(data.penjualan_hari_ini);

        newOrders.textContent =
            Number(data.pesanan_baru) || 0;

        pendingReturns.textContent =
            data.retur_tersedia
                ? Number(data.retur_menunggu) || 0
                : 'Belum tersedia';

        const laporanTerbit = data.laporan_bulanan_terbit;
        monthlyCashIn.textContent = laporanTerbit
            ? formatRupiah(data.kas_masuk_bulan_ini)
            : 'Belum terbit';
        monthlyCashOut.textContent = laporanTerbit
            ? formatRupiah(data.kas_keluar_bulan_ini)
            : 'Belum terbit';
        monthlyProfit.textContent = laporanTerbit
            ? formatRupiah(data.arus_kas_bersih_bulan_ini)
            : 'Belum terbit';


        // GRAFIK PENJUALAN
        salesChart.replaceChildren();

        const grafik = data.grafik_penjualan || [];

        if (grafik.length === 0) {
            salesChart.textContent = 'Belum ada data penjualan.';
            return;
        }

        const nilaiTertinggi = Math.max(
            ...grafik.map(item => Number(item.total) || 0),
            0
        );

        const namaHari = [
            'Min', 'Sen', 'Sel', 'Rab',
            'Kam', 'Jum', 'Sab'
        ];

        const sekarang = new Date();

        const tanggalHariIni = [
            sekarang.getFullYear(),
            String(sekarang.getMonth() + 1).padStart(2, '0'),
            String(sekarang.getDate()).padStart(2, '0')
        ].join('-');

        grafik.forEach(item => {

            const nilai = Number(item.total) || 0;

            const tinggi = nilaiTertinggi > 0
                ? Math.max((nilai / nilaiTertinggi) * 154, nilai > 0 ? 4 : 0)
                : 0;

            const tanggal = new Date(item.tanggal + 'T00:00:00');

            const chartItem = document.createElement('div');
            chartItem.className = 'chart-item';

            const bar = document.createElement('div');
            bar.className = 'chart-bar';

            if (item.tanggal === tanggalHariIni) {
                bar.classList.add('today');
            }

            bar.style.height = tinggi + 'px';
            bar.title =
                `${namaHari[tanggal.getDay()]} - ${formatRupiah(nilai)}`;

            const label = document.createElement('span');
            label.className = 'chart-label';
            label.textContent = namaHari[tanggal.getDay()];

            chartItem.append(bar, label);
            salesChart.appendChild(chartItem);
        });

    } catch (error) {
        console.error('Dashboard gagal dimuat:', error);

        salesToday.textContent = 'Gagal memuat';
        newOrders.textContent = 'Gagal memuat';
        pendingReturns.textContent = 'Gagal memuat';
        monthlyProfit.textContent = 'Gagal memuat';
        monthlyCashIn.textContent = 'Gagal memuat';
        monthlyCashOut.textContent = 'Gagal memuat';

        salesChart.textContent =
            'Grafik gagal dimuat. Silakan muat ulang halaman.';
    }
});

