const API_TRANSAKSI = '../../api/keuangan/daftar-transaksi.php';

const formFilter = document.getElementById('filterTransaksi');
const tabelTransaksi = document.getElementById('tabelTransaksi');
const infoTransaksi = document.getElementById('infoTransaksi');
const tombolSebelumnya = document.getElementById('transaksiSebelumnya');
const tombolBerikutnya = document.getElementById('transaksiBerikutnya');

let halamanAktif = 1;
let jumlahPerHalaman = 50;

function formatRupiah(nilai) {
    if (nilai === null || nilai === undefined) return '-';

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 2
    }).format(Number(nilai));
}

function buatSel(teks) {
    const td = document.createElement('td');
    td.textContent = teks ?? '-';
    return td;
}

function formatTanggal(tanggal) {
    if (!tanggal) return '-';

    const [tahun, bulan, hari] = tanggal.split('-');
    return `${hari}/${bulan}/${tahun}`;
}

function tampilkanTransaksi(items) {
    tabelTransaksi.replaceChildren();

    if (items.length === 0) {
        const baris = document.createElement('tr');
        const sel = buatSel('Tidak ada transaksi pada filter ini.');
        sel.colSpan = 15;
        baris.appendChild(sel);
        tabelTransaksi.appendChild(baris);
        return;
    }

    items.forEach(item => {
        const baris = document.createElement('tr');
        const jenis = item.jenis_transaksi === 'toko' ? 'Offline' : 'Online';
        const statusPembayaran = item.status_pembayaran || 'Belum ada catatan';
        const statusOperasional = item.status_verifikasi || 'Belum diperiksa';

        baris.append(
            buatSel(formatTanggal(item.tanggal)),
            buatSel(formatTanggal(item.tanggal_bayar)),
            buatSel(item.kode_transaksi),
            buatSel(jenis),
            buatSel(item.nama_pihak),
            buatSel(formatRupiah(item.total)),
            buatSel(item.metode ? item.metode.toUpperCase() : '-'),
            buatSel(formatRupiah(item.jumlah_bayar)),
            buatSel(statusPembayaran),
            buatSel(statusOperasional),
            buatSel(item.status_transaksi),
            buatSel(item.status_pemeriksaan || 'Belum direkonsiliasi'),
            buatSel(
                item.tanggal_pemeriksaan
                    ? `${item.nama_pemeriksa || '-'} • ${item.tanggal_pemeriksaan}`
                    : '-'
            ),
            buatSel(item.catatan_pemeriksaan || '-')
        );

        const selAksi = document.createElement('td');
        if (!item.id_pembayaran) {
            selAksi.textContent = 'Tidak ada pembayaran';
        } else {
            const tombolRekonsiliasi = document.createElement('button');
            tombolRekonsiliasi.type = 'button';
            tombolRekonsiliasi.className = 'finance-edit';
            tombolRekonsiliasi.textContent = item.status_pemeriksaan
                ? 'Periksa ulang'
                : 'Catat pemeriksaan';
            tombolRekonsiliasi.addEventListener('click', () => {
                simpanRekonsiliasi(item, tombolRekonsiliasi);
            });
            selAksi.appendChild(tombolRekonsiliasi);
        }
        baris.appendChild(selAksi);

        tabelTransaksi.appendChild(baris);
    });
}

async function simpanRekonsiliasi(item, tombol) {
    const catatan = await window.sportshopNotifications.prompt(
        'Catatan pemeriksaan (wajib jika pembayaran selisih atau bermasalah):',
        { value: '', submitText: 'Simpan catatan' }
    );

    if (catatan === null) return;

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Menyimpan pemeriksaan...'
    );

    try {
        const response = await fetch('../../api/keuangan/simpan-rekonsiliasi.php', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_pembayaran: item.id_pembayaran,
                catatan: catatan.trim()
            })
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mencatat rekonsiliasi.');
        }

        window.sportshopNotifications.toast(
            `${hasil.pesan}\nStatus: ${hasil.data.status_pemeriksaan}`
        );
        await muatTransaksi(halamanAktif);

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
        console.error('Gagal mencatat rekonsiliasi:', error);
    } finally {
        await selesaiLoading();
    }
}

async function muatTransaksi(halaman = 1) {
    const parameter = new URLSearchParams();
    const dataFilter = new FormData(formFilter);

    ['dari', 'sampai', 'jenis'].forEach(kunci => {
        const nilai = String(dataFilter.get(kunci) || '').trim();
        if (nilai && nilai !== 'semua') parameter.set(kunci, nilai);
    });
    parameter.set('halaman', String(halaman));

    infoTransaksi.textContent = 'Memuat transaksi...';
    tombolSebelumnya.disabled = true;
    tombolBerikutnya.disabled = true;
    const barisLoading = document.createElement('tr');
    const selLoading = buatSel('Memuat transaksi...');
    selLoading.colSpan = 15;
    barisLoading.appendChild(selLoading);
    tabelTransaksi.replaceChildren(barisLoading);

    try {
        const response = await fetch(`${API_TRANSAKSI}?${parameter.toString()}`, {
            credentials: 'same-origin',
            cache: 'no-store'
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat transaksi.');
        }

        const { items, pagination } = hasil.data;
        halamanAktif = pagination.halaman;
        jumlahPerHalaman = pagination.per_halaman;

        tampilkanTransaksi(items);

        const awal = pagination.total === 0
            ? 0
            : ((halamanAktif - 1) * jumlahPerHalaman) + 1;
        const akhir = Math.min(
            halamanAktif * jumlahPerHalaman,
            pagination.total
        );

        infoTransaksi.textContent =
            `Menampilkan ${awal}–${akhir} dari ${pagination.total} transaksi.`;
        tombolSebelumnya.disabled = halamanAktif <= 1;
        tombolBerikutnya.disabled =
            halamanAktif >= pagination.total_halaman;

    } catch (error) {
        infoTransaksi.textContent = error.message;
        const baris = document.createElement('tr');
        const sel = buatSel(error.message);
        sel.colSpan = 15;
        baris.appendChild(sel);
        tabelTransaksi.replaceChildren(baris);
        console.error('Gagal memuat transaksi keuangan:', error);
    }
}

formFilter.addEventListener('submit', async event => {
    event.preventDefault();
    const tombol = formFilter.querySelector('button[type="submit"]');
    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Memuat transaksi...'
    );
    try {
        await muatTransaksi(1);
    } finally {
        await selesaiLoading();
    }
});

formFilter.addEventListener('reset', () => {
    window.setTimeout(() => muatTransaksi(1), 0);
});

tombolSebelumnya.addEventListener('click', () => {
    if (halamanAktif > 1) muatTransaksi(halamanAktif - 1);
});

tombolBerikutnya.addEventListener('click', () => {
    muatTransaksi(halamanAktif + 1);
});

muatTransaksi();
