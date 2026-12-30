document.addEventListener('DOMContentLoaded', () => {
    const API = '../../api/pesanan/';

    const tabelPesanan = document.getElementById('pesananTableBody');
    const pesanPesanan = document.getElementById('pesanPesanan');

    const filterButtons = document.querySelectorAll('.filter-status');

    const formUpdate = document.getElementById('updateStatusForm');
    const pilihPesanan = document.getElementById('idTransaksi');
    const pilihStatus = document.getElementById('statusBaru');
    const inputResi = document.getElementById('noResi');

    const pesanUpdate = document.getElementById('pesanUpdateStatus');
    const tombolSimpan = document.getElementById('simpanStatusBtn');

    let daftarPesanan = [];
    let filterAktif = 'semua';

    function aman(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function rupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    }

    function formatTanggal(tanggal) {
        if (!tanggal) return '-';

        return new Date(tanggal).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    async function ambilJSON(url, opsi = {}) {
        const response = await fetch(url, {
            credentials: 'same-origin',
            ...opsi
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Terjadi kesalahan.');
        }

        return hasil;
    }

    function namaStatus(status) {
        const daftar = {
            'belum dibayar': 'Belum Dibayar',
            'transaksi berhasil': 'Baru',
            'diproses': 'Diproses',
            'dikirim': 'Dikirim',
            'selesai': 'Selesai'
        };

        return daftar[status] || status;
    }

    function namaPembayaran(item) {
    if (
        item.status_pembayaran === 'lunas' &&
        item.status_verifikasi === 'disetujui'
    ) {
        return 'Dibayar';
    }

    if (item.status_verifikasi === 'ditolak') {
        return 'Ditolak';
    }

    if (item.status_pembayaran === 'pending') {
        return 'Menunggu';
    }

    return item.status_pembayaran || '-';
}

    function renderPesanan() {
        let hasil = daftarPesanan;

        if (filterAktif === 'baru') {
            hasil = hasil.filter(item =>
                item.status_transaksi === 'transaksi berhasil'
            );
        } else if (filterAktif !== 'semua') {
            hasil = hasil.filter(item =>
                item.status_transaksi === filterAktif
            );
        }

        if (hasil.length === 0) {
            tabelPesanan.innerHTML = `
                <tr>
                    <td colspan="7">Tidak ada pesanan pada status ini.</td>
                </tr>
            `;
            return;
        }

        tabelPesanan.innerHTML = hasil.map(item => {
            const bisaDiubah = [
                'transaksi berhasil',
                'diproses',
                'dikirim'
            ].includes(item.status_transaksi);

            return `
                <tr>
                    <td>${aman(item.kode_transaksi)}</td>
                    <td>${aman(item.nama_pelanggan)}</td>
                    <td>${formatTanggal(item.tanggal)}</td>
                    <td>${rupiah(item.total)}</td>
                    <td>${aman(namaPembayaran(item))}</td>
                    <td>
    ${aman(namaStatus(item.status_transaksi))}
    ${
        item.no_resi
        ? `<br><small>Resi: ${aman(item.no_resi)}</small>`
        : ''
    }
</td>
                    <td>
                        ${
                            bisaDiubah
                            ? `<button
                                type="button"
                                class="pilih-pesanan"
                                data-id="${aman(item.id_transaksi)}">
                                Ubah Status
                              </button>`
                            : '-'
                        }
                    </td>
                </tr>
            `;
        }).join('');
    }

    function isiPilihanPesanan() {
    pilihPesanan.innerHTML = `
        <option value="">Pilih pesanan</option>
    `;

    const pesananAktif = daftarPesanan.filter(item =>
        ['transaksi berhasil', 'diproses', 'dikirim']
            .includes(item.status_transaksi) &&
        item.status_pembayaran === 'lunas' &&
        item.status_verifikasi === 'disetujui'
    );

    pesananAktif.forEach(item => {
        const option = document.createElement('option');

        option.value = item.id_transaksi;
        option.textContent =
            `${item.kode_transaksi} - ${item.nama_pelanggan}`;

        pilihPesanan.appendChild(option);
    });
}

    function aturPilihanStatus() {
        const item = daftarPesanan.find(
            p => Number(p.id_transaksi) === Number(pilihPesanan.value)
        );

        pilihStatus.innerHTML = `
            <option value="">Pilih status</option>
        `;

        if (!item) return;

        const statusBerikutnya = {
            'transaksi berhasil': ['diproses'],
            'diproses': ['dikirim'],
            'dikirim': ['selesai']
        };

        const pilihan = statusBerikutnya[item.status_transaksi] || [];

        pilihan.forEach(status => {
            const option = document.createElement('option');
            option.value = status;
            option.textContent = namaStatus(status);
            pilihStatus.appendChild(option);
        });
    }

    async function muatPesanan() {
        pesanPesanan.textContent = 'Memuat data pesanan...';

        try {
            const hasil = await ambilJSON(API + 'daftar-admin.php');

            daftarPesanan = hasil.data?.items || [];

            renderPesanan();
            isiPilihanPesanan();

            pesanPesanan.textContent =
                `${daftarPesanan.length} pesanan ditemukan.`;

        } catch (error) {
            pesanPesanan.textContent = error.message;
            console.error(error);
        }
    }

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(item =>
                item.classList.remove('active')
            );

            button.classList.add('active');

            filterAktif = button.dataset.status;
            renderPesanan();
        });
    });

    tabelPesanan.addEventListener('click', event => {
        const tombol = event.target.closest('.pilih-pesanan');

        if (!tombol) return;

        pilihPesanan.value = tombol.dataset.id;
        aturPilihanStatus();

        document.getElementById('updateStatusForm')
            .scrollIntoView({ behavior: 'smooth' });
    });

    pilihPesanan.addEventListener('change', aturPilihanStatus);

    pilihStatus.addEventListener('change', () => {
        inputResi.required = pilihStatus.value === 'dikirim';

        if (pilihStatus.value !== 'dikirim') {
            inputResi.value = '';
        }
    });

    formUpdate.addEventListener('submit', async event => {
        event.preventDefault();

        const id = Number(pilihPesanan.value);
        const status = pilihStatus.value;
        const noResi = inputResi.value.trim();

        if (!id || !status) {
            pesanUpdate.textContent = 'Pilih pesanan dan status terlebih dahulu.';
            return;
        }

        if (status === 'dikirim' && !noResi) {
            pesanUpdate.textContent = 'Nomor resi wajib diisi.';
            return;
        }

        const selesaiLoading = window.sportshopLoading.button(
            tombolSimpan,
            'Memperbarui pesanan...'
        );

        try {
            const hasil = await ambilJSON(API + 'update-status.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_transaksi: id,
                    status_transaksi: status,
                    no_resi: noResi
                })
            });

            pesanUpdate.textContent =
                hasil.pesan || 'Status pesanan berhasil diperbarui.';

            formUpdate.reset();
            inputResi.required = false;

            await muatPesanan();

        } catch (error) {
            pesanUpdate.textContent = error.message;
        } finally {
            await selesaiLoading();
        }
    });

    muatPesanan();
});
