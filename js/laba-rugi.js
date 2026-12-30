const tombolPeriode = document.querySelectorAll('.finance-period-button');
const labelPeriode = document.querySelector('.finance-period-label');
const tabelLaporan = document.querySelector('.finance-report-table tbody');
const kartuKpi = document.querySelectorAll('.finance-kpi strong');
const nilaiGrafik = document.querySelectorAll('.finance-chart-value');
const batangGrafik = document.querySelectorAll('.finance-chart-bar');
const tombolTerbitkan = document.getElementById('publishFinanceReportBtn');

let periodeAktif = 'mingguan';
let tanggalAktif = new Date().toISOString().slice(0, 10);
let laporanTerakhir = null;

const formatterRupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
});

function labelKategori(kategori) {
    const label = {
        'pembayaran gaji karyawan': 'Pembayaran gaji karyawan',
        'pembelian stok barang': 'Pembelian stok barang',
        'biaya operasional': 'Biaya operasional',
        laba: 'Laba (catatan lama)',
        'penjualan stok barang': 'Penjualan stok barang (catatan lama)'
    };

    return label[kategori] || kategori;
}

function formatRupiah(nilai) {
    const bagian = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(nilai ?? '0'));

    if (!bagian) {
        throw new Error('Nominal laporan tidak valid.');
    }

    const negatif = bagian[1] === '-';
    const bilangan = BigInt(bagian[2]);
    const pecahan = (bagian[3] || '').padEnd(2, '0').slice(0, 2);
    const nominalUtama = formatterRupiah.format(negatif ? -bilangan : bilangan);

    return `${negatif && bilangan === 0n ? `-${nominalUtama}` : nominalUtama},${pecahan}`;
}

function formatJuta(nilai) {
    return (Number(nilai) / 1000000).toLocaleString('id-ID', {
        maximumFractionDigits: 2
    }) + ' jt';
}

function formatTanggal(tanggal) {
    return new Date(tanggal + 'T00:00:00').toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function tambahBagian(judul) {
    const row = document.createElement('tr');
    row.className = 'finance-group-row';

    const cellJudul = document.createElement('td');
    cellJudul.textContent = judul;
    const cellJumlah = document.createElement('td');

    row.append(cellJudul, cellJumlah);
    tabelLaporan.appendChild(row);
}

function tambahBaris(judul, jumlah, total = false) {
    const row = document.createElement('tr');
    if (total) row.className = 'finance-total-row';

    const cellJudul = document.createElement('td');
    cellJudul.textContent = judul;
    const cellJumlah = document.createElement('td');
    cellJumlah.textContent = jumlah === null ? 'Tidak tersedia' : formatRupiah(jumlah);

    row.append(cellJudul, cellJumlah);
    tabelLaporan.appendChild(row);
}

function tampilkanLaporan(data) {
    const penjualan = data.penjualan;
    const penerimaan = data.penerimaan_penjualan;
    const arusKas = data.arus_kas;

    labelPeriode.textContent =
        `Periode: ${formatTanggal(data.tanggal_mulai)} – ${formatTanggal(data.tanggal_akhir)}`;
    tabelLaporan.replaceChildren();

    tambahBagian('OMZET TRANSAKSI TERVERIFIKASI');
    tambahBaris('Online', penjualan.online);
    tambahBaris('Offline', penjualan.offline);
    tambahBaris('Total omzet terverifikasi', penjualan.total, true);

    tambahBagian('PENERIMAAN KAS');
    tambahBaris('Pembayaran online terverifikasi', penerimaan.online);
    tambahBaris('Pembayaran offline terverifikasi', penerimaan.offline);
    tambahBaris('Pendapatan lain tercatat', data.pendapatan_lain);
    tambahBaris('Total kas masuk', arusKas.total_masuk, true);

    tambahBagian('PENGELUARAN');
    if (data.pengeluaran.daftar.length === 0) {
        tambahBaris('Tidak ada pengeluaran pada periode ini', '0.00');
    } else {
        data.pengeluaran.daftar.forEach(item => {
            tambahBaris(labelKategori(item.kategori), item.jumlah);
        });
    }
    tambahBaris('Total pengeluaran', data.pengeluaran.total, true);

    tambahBagian('PENGEMBALIAN DANA');
    tambahBaris('Refund yang sudah selesai', data.refund_selesai);

    tambahBagian('ARUS KAS');
    tambahBaris('Total kas keluar (pengeluaran + refund)', arusKas.total_keluar);
    tambahBaris('Arus kas bersih periode', arusKas.bersih_periode, true);

    tambahBagian('PEMASUKAN LAMA DIKECUALIKAN DARI ARUS KAS');
    data.legacy_pemasukan_dikecualikan.daftar.forEach(item => {
        tambahBaris(labelKategori(item.kategori), item.jumlah);
    });
    tambahBaris(
        'Total pemasukan lama yang tidak dihitung',
        data.legacy_pemasukan_dikecualikan.total,
        true
    );

    tambahBagian('LABA');
    tambahBaris(data.laba.alasan, null);

    kartuKpi[0].textContent = formatRupiah(penjualan.total);
    kartuKpi[1].textContent = formatRupiah(arusKas.total_masuk);
    kartuKpi[2].textContent = formatRupiah(arusKas.bersih_periode);

    const nilai = [
        arusKas.total_masuk,
        arusKas.total_keluar,
        arusKas.bersih_periode
    ];
    const angkaGrafik = nilai.map(item => Number(item) || 0);
    const nilaiMaksimum = Math.max(...angkaGrafik.map(Math.abs), 1);

    nilaiGrafik.forEach((elemen, index) => {
        elemen.textContent = formatJuta(nilai[index]);
    });

    batangGrafik.forEach((batang, index) => {
        const tinggi = angkaGrafik[index] === 0
            ? 0
            : Math.max((Math.abs(angkaGrafik[index]) / nilaiMaksimum) * 100, 2);
        batang.style.height = `${tinggi}%`;
    });
}

async function muatLaporan(periode) {
    periodeAktif = periode;

    tombolTerbitkan.disabled = true;
    tombolPeriode.forEach(tombol => {
        const aktif = tombol.dataset.periode === periode;
        tombol.classList.toggle('active', aktif);
        tombol.setAttribute('aria-pressed', aktif ? 'true' : 'false');
    });

    labelPeriode.textContent = 'Memuat laporan...';

    try {
        const parameter = new URLSearchParams({
            periode,
            tanggal: tanggalAktif
        });
        const response = await fetch(
            `../../api/keuangan/laba-rugi.php?${parameter.toString()}`,
            {
                credentials: 'same-origin',
                cache: 'no-store'
            }
        );
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat laporan.');
        }

        laporanTerakhir = hasil.data;
        tampilkanLaporan(laporanTerakhir);
        tombolTerbitkan.disabled = false;

    } catch (error) {
        laporanTerakhir = null;
        tombolTerbitkan.disabled = true;
        labelPeriode.textContent = 'Gagal memuat laporan';
        tabelLaporan.replaceChildren();
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 2;
        cell.textContent = error.message;
        row.appendChild(cell);
        tabelLaporan.appendChild(row);
        console.error('Laporan keuangan:', error);
    }
}

tombolPeriode.forEach((tombol, index) => {
    const daftarPeriode = ['harian', 'mingguan', 'bulanan'];
    tombol.dataset.periode = daftarPeriode[index];
    tombol.addEventListener('click', () => muatLaporan(daftarPeriode[index]));
});

async function terbitkanLaporan() {
    if (!laporanTerakhir) {
        window.sportshopNotifications.toast('Rekap keuangan belum berhasil dimuat.');
        return;
    }

    const konfirmasi = await window.sportshopNotifications.confirm(
        `Terbitkan laporan ${periodeAktif} untuk ${laporanTerakhir.tanggal_mulai} sampai ${laporanTerakhir.tanggal_akhir}? ` +
        'Laporan ini akan disimpan sebagai snapshot baru untuk Admin/Pemilik.',
        { confirmText: 'Terbitkan laporan' }
    );
    if (!konfirmasi) return;

    tombolTerbitkan.disabled = true;
    tombolTerbitkan.textContent = 'MENERBITKAN...';

    try {
        const response = await fetch('../../api/keuangan/terbitkan-laporan.php', {
            method: 'POST',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                periode: periodeAktif,
                tanggal: tanggalAktif
            })
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses || !hasil.data?.laporan) {
            throw new Error(hasil.pesan || 'Gagal menerbitkan laporan keuangan.');
        }

        laporanTerakhir = hasil.data.laporan;
        tampilkanLaporan(laporanTerakhir);
        window.sportshopNotifications.toast(hasil.pesan || 'Laporan berhasil diterbitkan untuk Admin/Pemilik.');
    } catch (error) {
        console.error('Penerbitan laporan keuangan:', error);
        window.sportshopNotifications.toast(error.message || 'Gagal menerbitkan laporan keuangan.');
    } finally {
        tombolTerbitkan.textContent = 'TERBITKAN LAPORAN';
        tombolTerbitkan.disabled = laporanTerakhir === null;
    }
}

tombolTerbitkan.addEventListener('click', terbitkanLaporan);

muatLaporan(periodeAktif);

function exportExcel() {
    if (!laporanTerakhir) {
        window.sportshopNotifications.toast('Data laporan belum tersedia.');
        return;
    }

    if (typeof XLSX === 'undefined') {
        window.sportshopNotifications.toast('Library Excel belum berhasil dimuat. Periksa koneksi internet.');
        return;
    }

    const data = laporanTerakhir;
    const baris = [
        ['REKAP KEUANGAN TOKO OLAHRAGA'],
        ['Periode', data.periode],
        ['Tanggal mulai', data.tanggal_mulai],
        ['Tanggal akhir', data.tanggal_akhir],
        [],
        ['OMZET TRANSAKSI TERVERIFIKASI', ''],
        ['Online', data.penjualan.online],
        ['Offline', data.penjualan.offline],
        ['Total omzet terverifikasi', data.penjualan.total],
        [],
        ['PENERIMAAN KAS', ''],
        ['Pembayaran online', data.penerimaan_penjualan.online],
        ['Pembayaran offline', data.penerimaan_penjualan.offline],
        ['Pendapatan lain tercatat', data.pendapatan_lain],
        ['Total kas masuk', data.arus_kas.total_masuk],
        [],
        ['PENGELUARAN', '']
    ];

    data.pengeluaran.daftar.forEach(item => {
        baris.push([labelKategori(item.kategori), item.jumlah]);
    });

    baris.push(
        ['Total pengeluaran', data.pengeluaran.total],
        [],
        ['Refund selesai', data.refund_selesai],
        ['Total kas keluar', data.arus_kas.total_keluar],
        ['Arus kas bersih periode', data.arus_kas.bersih_periode],
        [],
        ['PEMASUKAN LAMA DIKECUALIKAN', '']
    );

    data.legacy_pemasukan_dikecualikan.daftar.forEach(item => {
        baris.push([labelKategori(item.kategori), item.jumlah]);
    });

    baris.push(
        ['Total pemasukan lama dikecualikan', data.legacy_pemasukan_dikecualikan.total],
        [],
        ['Laba', data.laba.alasan]
    );

    const worksheet = XLSX.utils.aoa_to_sheet(baris);
    worksheet['!cols'] = [{ wch: 42 }, { wch: 24 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Keuangan');
    XLSX.writeFile(
        workbook,
        `rekap-keuangan-${data.periode}-${data.tanggal_mulai}.xlsx`
    );
}

document.querySelectorAll('.finance-export')[1].addEventListener('click', exportExcel);

function exportPDF() {
    if (!laporanTerakhir) {
        window.sportshopNotifications.toast('Data laporan belum tersedia.');
        return;
    }

    window.print();
}

document.querySelectorAll('.finance-export')[0].addEventListener('click', exportPDF);
