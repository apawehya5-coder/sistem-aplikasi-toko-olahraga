document.addEventListener('DOMContentLoaded', function () {
    const root = new URL('../../', window.location.href);

    const tabs = document.querySelectorAll('.report-tab');
    const dateFrom = document.getElementById('dateFrom');
    const dateTo = document.getElementById('dateTo');
    const showButton = document.getElementById('showReportBtn');
    const tableHead = document.getElementById('reportTableHead');
    const tableBody = document.getElementById('reportTableBody');
    const totalLabel = document.getElementById('totalLabel');
    const totalValue = document.getElementById('totalValue');

    let tabAktif = 'penjualan';

    const rupiah = angka => new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka) || 0);

    const rupiahPresisi = angka => {
        const bagian = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(angka ?? '0'));
        if (!bagian) throw new Error('Nominal laporan tidak valid.');

        const negatif = bagian[1] === '-';
        const bilangan = BigInt(bagian[2]);
        const pecahan = (bagian[3] || '').padEnd(2, '0').slice(0, 2);
        const utama = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(negatif ? -bilangan : bilangan);

        return `${negatif && bilangan === 0n ? `-${utama}` : utama},${pecahan}`;
    };

    const tanggal = nilai => {
        if (!nilai) return '-';
        return new Date(nilai + 'T00:00:00').toLocaleDateString('id-ID');
    };

    function header(kolom) {
        tableHead.replaceChildren();
        const tr = document.createElement('tr');

        kolom.forEach(teks => {
            const th = document.createElement('th');
            th.textContent = teks;
            tr.appendChild(th);
        });

        tableHead.appendChild(tr);
    }

    function baris(data) {
        const tr = document.createElement('tr');

        data.forEach(nilai => {
            const td = document.createElement('td');
            td.textContent = nilai ?? '-';
            tr.appendChild(td);
        });

        tableBody.appendChild(tr);
    }

    function detailLaporanKeuangan(item) {
        const snapshot = item.data_snapshot;
        if (!snapshot || typeof snapshot !== 'object') {
            throw new Error('Snapshot laporan tidak valid.');
        }

        const detail = document.createElement('div');
        detail.className = 'published-report-detail';
        const table = document.createElement('table');
        table.className = 'report-table published-report-detail-table';
        const body = document.createElement('tbody');

        function bagian(judul) {
            const row = document.createElement('tr');
            row.className = 'finance-group-row';
            const cell = document.createElement('td');
            cell.colSpan = 2;
            cell.textContent = judul;
            row.appendChild(cell);
            body.appendChild(row);
        }

        function nilai(judul, nominal, total = false) {
            const row = document.createElement('tr');
            if (total) row.className = 'finance-total-row';
            const label = document.createElement('td');
            label.textContent = judul;
            const value = document.createElement('td');
            value.textContent = nominal === null
                ? 'Tidak tersedia'
                : rupiahPresisi(nominal);
            row.append(label, value);
            body.appendChild(row);
        }

        bagian('OMZET TERVERIFIKASI');
        nilai('Online', snapshot.penjualan.online);
        nilai('Offline', snapshot.penjualan.offline);
        nilai('Total omzet', snapshot.penjualan.total, true);

        bagian('KAS MASUK');
        nilai('Pembayaran online', snapshot.penerimaan_penjualan.online);
        nilai('Pembayaran offline', snapshot.penerimaan_penjualan.offline);
        nilai('Pendapatan lain', snapshot.pendapatan_lain);
        nilai('Total kas masuk', snapshot.arus_kas.total_masuk, true);

        bagian('PENGELUARAN');
        snapshot.pengeluaran.daftar.forEach(pengeluaran => {
            nilai(pengeluaran.kategori, pengeluaran.jumlah);
        });
        nilai('Total pengeluaran', snapshot.pengeluaran.total, true);

        bagian('REFUND DAN ARUS KAS');
        nilai('Refund selesai', snapshot.refund_selesai);
        nilai('Total kas keluar', snapshot.arus_kas.total_keluar);
        nilai('Arus kas bersih periode', snapshot.arus_kas.bersih_periode, true);

        bagian('PEMASUKAN LAMA DIKECUALIKAN');
        snapshot.legacy_pemasukan_dikecualikan.daftar.forEach(pemasukan => {
            nilai(pemasukan.kategori, pemasukan.jumlah);
        });
        nilai(
            'Total pemasukan lama dikecualikan',
            snapshot.legacy_pemasukan_dikecualikan.total,
            true
        );

        bagian('LABA');
        const alasan = document.createElement('tr');
        const alasanCell = document.createElement('td');
        alasanCell.colSpan = 2;
        alasanCell.textContent = snapshot.laba.alasan;
        alasan.appendChild(alasanCell);
        body.appendChild(alasan);

        table.appendChild(body);
        detail.appendChild(table);
        return detail;
    }

    function barisLaporanKeuangan(item) {
        const row = document.createElement('tr');
        const tanggalTerbit = item.tanggal_terbit.split(' ');
        const waktuTerbit = tanggalTerbit.length > 1
            ? ` ${tanggalTerbit[1].slice(0, 5)}`
            : '';
        const nilai = [
            `${tanggal(tanggalTerbit[0])}${waktuTerbit}`,
            item.periode,
            `${tanggal(item.tanggal_mulai)} - ${tanggal(item.tanggal_akhir)}`,
            item.nama_penerbit,
            rupiahPresisi(item.omzet_terverifikasi),
            rupiahPresisi(item.kas_masuk),
            rupiahPresisi(item.kas_keluar),
            rupiahPresisi(item.arus_kas_bersih)
        ];

        nilai.forEach(teks => {
            const cell = document.createElement('td');
            cell.textContent = teks;
            row.appendChild(cell);
        });

        const actionCell = document.createElement('td');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'published-report-toggle';
        button.textContent = 'Lihat detail';
        button.addEventListener('click', () => {
            const nextRow = row.nextElementSibling;
            if (nextRow && nextRow.classList.contains('published-report-detail-row')) {
                nextRow.remove();
                button.textContent = 'Lihat detail';
                return;
            }

            const detailRow = document.createElement('tr');
            detailRow.className = 'published-report-detail-row';
            const cell = document.createElement('td');
            cell.colSpan = 9;
            cell.appendChild(detailLaporanKeuangan(item));
            detailRow.appendChild(cell);
            row.after(detailRow);
            button.textContent = 'Tutup detail';
        });
        actionCell.appendChild(button);
        row.appendChild(actionCell);
        tableBody.appendChild(row);
    }

    function pesan(teks, jumlahKolom) {
        tableBody.replaceChildren();
        const tr = document.createElement('tr');
        const td = document.createElement('td');

        td.colSpan = jumlahKolom;
        td.textContent = teks;

        tr.appendChild(td);
        tableBody.appendChild(tr);
    }

    async function muatLaporan() {
        const konfigurasi = {
            retur: {
                endpoint: 'api/laporan/retur.php',
                kolom: [
                    'Tanggal Pengajuan',
                    'No. Transaksi',
                    'Produk',
                    'Jumlah',
                    'Alasan',
                    'Status',
                    'Catatan Admin'
                ]
            },
            penjualan: {
                endpoint: 'api/laporan/penjualan.php',
                kolom: [
                    'No. Transaksi', 'Tanggal', 'Jenis',
                    'Pelanggan / Kasir', 'Total', 'Status'
                ]
            },
            mutasi: {
                endpoint: 'api/laporan/mutasi.php',
                kolom: [
                    'Tanggal', 'Produk', 'Jenis Mutasi',
                    'Jumlah', 'Petugas', 'Keterangan'
                ]
            },
            keuangan: {
                endpoint: 'api/laporan/keuangan.php',
                kolom: [
                    'Tanggal terbit', 'Periode', 'Rentang laporan',
                    'Penyusun', 'Omzet terverifikasi', 'Kas masuk',
                    'Kas keluar', 'Arus kas bersih', 'Detail'
                ]
            }
        };

        const config = konfigurasi[tabAktif];
        if (!config) return;

        header(config.kolom);
        pesan('Memuat data...', config.kolom.length);
        totalValue.textContent = 'Memuat...';

        const parameter = new URLSearchParams();

        if (dateFrom.value) parameter.set('dari', dateFrom.value);
        if (dateTo.value) parameter.set('sampai', dateTo.value);

        try {
            const url = new URL(config.endpoint, root);
            url.search = parameter.toString();

            const response = await fetch(url, {
                credentials: 'same-origin',
                cache: 'no-store'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil laporan.');
            }

            const data = hasil.data;
            tableBody.replaceChildren();

            if (tabAktif === 'retur') {
    totalLabel.textContent = 'Total pengajuan retur:';

    if (!data.retur.length) {
        pesan('Belum ada pengajuan retur pada periode ini.', 7);
    } else {
        data.retur.forEach(item => {
            baris([
                tanggal(item.tanggal_pengajuan?.substring(0, 10)),
                item.kode_transaksi,
                item.nama_produk,
                item.jumlah,
                item.alasan,
                item.status,
                item.catatan_admin || '-'
            ]);
        });
    }

    totalValue.textContent = data.total_retur + ' pengajuan';
}

            if (tabAktif === 'penjualan') {
                totalLabel.textContent = 'Total nilai transaksi periode ini:';

                if (!data.transaksi.length) {
                    pesan('Belum ada transaksi pada periode ini.', 6);
                } else {
                    data.transaksi.forEach(item => {
                        baris([
                            item.kode_transaksi,
                            tanggal(item.tanggal),
                            item.jenis_transaksi,
                            item.nama_pihak,
                            rupiah(item.total),
                            item.status_transaksi
                        ]);
                    });
                }

                totalValue.textContent = rupiah(data.total_penjualan);
            }

            if (tabAktif === 'mutasi') {
                totalLabel.textContent = 'Total barang masuk / keluar:';

                if (!data.mutasi.length) {
                    pesan('Belum ada mutasi stok pada periode ini.', 6);
                } else {
                    data.mutasi.forEach(item => {
                        baris([
                            tanggal(item.tanggal),
                            item.nama_produk,
                            item.jenis_mutasi,
                            item.jumlah,
                            item.nama_petugas,
                            item.keterangan
                        ]);
                    });
                }

                totalValue.textContent =
                    `Masuk: ${data.total_masuk} | Keluar: ${data.total_keluar}`;
            }

            if (tabAktif === 'keuangan') {
                totalLabel.textContent = 'Jumlah laporan keuangan yang diterbitkan:';

                if (!data.laporan.length) {
                    pesan('Belum ada laporan keuangan yang diterbitkan pada periode ini.', 9);
                } else {
                    data.laporan.forEach(barisLaporanKeuangan);
                }

                totalValue.textContent = `${data.total_laporan} laporan`;
            }

        } catch (error) {
            console.error(error);
            pesan(error.message, config.kolom.length);
            totalValue.textContent = 'Gagal memuat';
        }
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', function () {
            const tujuan = this.dataset.tab;

            if (!['penjualan', 'retur', 'mutasi', 'keuangan'].includes(tujuan)) {
    return;
}

            tabAktif = tujuan;
            tabs.forEach(item => item.classList.remove('active'));
            this.classList.add('active');

            muatLaporan();
        });
    });

    showButton.addEventListener('click', async function () {
        if (dateFrom.value && dateTo.value && dateFrom.value > dateTo.value) {
            window.sportshopNotifications.toast('Tanggal awal tidak boleh melebihi tanggal akhir.');
            return;
        }

        const selesaiLoading = window.sportshopLoading.button(
            showButton,
            'Memuat laporan...'
        );
        try {
            await muatLaporan();
        } finally {
            await selesaiLoading();
        }
    });

    document.getElementById('exportPdfBtn').addEventListener('click', function () {
        window.sportshopNotifications.toast('Export PDF belum tersedia.');
    });

    document.getElementById('exportExcelBtn').addEventListener('click', function () {
        window.sportshopNotifications.toast('Export Excel belum tersedia.');
    });

    muatLaporan();
});
