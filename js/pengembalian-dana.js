const API_DAFTAR_REFUND = '../../api/keuangan/daftar-pengembalian-dana.php';
const API_SIMPAN_REFUND = '../../api/keuangan/simpan-pengembalian-dana.php';
const API_UBAH_STATUS_REFUND = '../../api/keuangan/ubah-status-pengembalian.php';

const formRefund = document.getElementById('formPengembalianDana');
const tabelRefund = document.getElementById('tabelPengembalianDana');
const totalRefundSelesai = document.getElementById('totalRefundSelesai');
const jumlahCatatanRefund = document.getElementById('jumlahCatatanRefund');

const formatterRupiahRefund = new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    });

function rupiahRefund(nilai) {
    const [bilangan = '0', pecahan = ''] = String(nilai ?? '0').split('.');
    return `${formatterRupiahRefund.format(BigInt(bilangan))},${pecahan.padEnd(2, '0').slice(0, 2)}`;
}

function selRefund(teks) {
    const td = document.createElement('td');
    td.textContent = teks ?? '-';
    return td;
}

function tanggalRefund(tanggal) {
    if (!tanggal) return '-';
    const [tahun, bulan, hari] = tanggal.split('-');
    return `${hari}/${bulan}/${tahun}`;
}

function tampilkanRefund(items, summary) {
    tabelRefund.replaceChildren();
    jumlahCatatanRefund.textContent = String(items.length);
    totalRefundSelesai.textContent = rupiahRefund(summary.total_selesai);

    if (items.length === 0) {
        const row = document.createElement('tr');
        const cell = selRefund('Belum ada catatan refund.');
        cell.colSpan = 8;
        row.appendChild(cell);
        tabelRefund.appendChild(row);
        return;
    }

    items.forEach(item => {
        const row = document.createElement('tr');
        const jenis = item.jenis_transaksi === 'toko' ? 'Offline' : 'Online';

        row.append(
            selRefund(tanggalRefund(item.tanggal)),
            selRefund(item.kode_transaksi),
            selRefund(jenis),
            selRefund(rupiahRefund(item.jumlah)),
            selRefund(item.status),
            selRefund(item.keterangan || '-'),
            selRefund(item.nama_petugas || '-')
        );

        const aksi = document.createElement('td');
        if (item.status === 'diproses') {
            const selesai = document.createElement('button');
            selesai.type = 'button';
            selesai.className = 'finance-edit';
            selesai.textContent = 'Tandai selesai';
            selesai.addEventListener('click', () => {
                ubahStatusRefund(item.id_pengembalian, 'selesai', selesai);
            });

            const batalkan = document.createElement('button');
            batalkan.type = 'button';
            batalkan.className = 'finance-edit';
            batalkan.textContent = 'Batalkan';
            batalkan.addEventListener('click', () => {
                ubahStatusRefund(item.id_pengembalian, 'dibatalkan', batalkan);
            });

            aksi.append(selesai, document.createTextNode(' | '), batalkan);
        } else {
            aksi.textContent = '-';
        }
        row.appendChild(aksi);
        tabelRefund.appendChild(row);
    });
}

async function muatRefund() {
    try {
        const response = await fetch(API_DAFTAR_REFUND, {
            credentials: 'same-origin',
            cache: 'no-store'
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat catatan refund.');
        }

        tampilkanRefund(hasil.data.items, hasil.data.summary);

    } catch (error) {
        const row = document.createElement('tr');
        const cell = selRefund(error.message);
        cell.colSpan = 8;
        tabelRefund.replaceChildren(row);
        row.appendChild(cell);
        console.error('Gagal memuat refund:', error);
    }
}

async function ubahStatusRefund(id, status, tombol) {
    const pesan = status === 'selesai'
        ? 'Pastikan dana refund sudah benar-benar dibayarkan. Tandai selesai?'
        : 'Batalkan refund yang masih diproses?';

    if (!await window.sportshopNotifications.confirm(
        pesan,
        { danger: status !== 'selesai', confirmText: 'Konfirmasi' }
    )) return;

    tombol.disabled = true;

    try {
        const response = await fetch(API_UBAH_STATUS_REFUND, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_pengembalian: id,
                status
            })
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memperbarui status refund.');
        }

        await muatRefund();

    } catch (error) {
        tombol.disabled = false;
        window.sportshopNotifications.toast(error.message);
        console.error('Gagal memperbarui status refund:', error);
    }
}

formRefund.addEventListener('submit', async event => {
    event.preventDefault();

    const data = {
        kode_transaksi: document.getElementById('kodeTransaksiRefund').value.trim(),
        tanggal: document.getElementById('tanggalRefund').value,
        jumlah: document.getElementById('jumlahRefund').value,
        keterangan: document.getElementById('keteranganRefund').value.trim()
    };
    const tombol = formRefund.querySelector('button[type="submit"]');
    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Menyimpan refund...'
    );
    const selesaiOverlay = window.sportshopLoading.overlay(
        'Refund sedang dicatat...'
    );

    try {
        const response = await fetch(API_SIMPAN_REFUND, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal menyimpan refund.');
        }

        window.sportshopNotifications.toast('Refund tercatat sebagai diproses. Tandai selesai setelah dana benar-benar dibayarkan.');
        formRefund.reset();
        await muatRefund();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
        console.error('Gagal menyimpan refund:', error);
    } finally {
        await Promise.all([selesaiLoading(), selesaiOverlay()]);
    }
});

muatRefund();
