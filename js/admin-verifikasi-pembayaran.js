document.addEventListener('DOMContentLoaded', () => {
    const API_LIST = '../../api/pembayaran/daftar-verifikasi.php';
    const API_VERIFIKASI = '../../api/pembayaran/verifikasi.php';

    const tbody = document.getElementById('pembayaranTableBody');
    const pesan = document.getElementById('pesanVerifikasi');

    if (!tbody || !pesan) {
    console.error('Elemen tabel pembayaran tidak ditemukan.');
    return;
}

    const formatRupiah = angka => new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(angka);

    function buatSel(teks) {
        const td = document.createElement('td');
        td.textContent = teks ?? '-';
        return td;
    }

    async function muatPembayaran() {
        tbody.replaceChildren();
        pesan.textContent = 'Memuat data pembayaran...';

        try {
            const response = await fetch(API_LIST, {
                credentials: 'same-origin',
                cache: 'no-store'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil pembayaran.');
            }

            const items = hasil.data.items || [];

            if (!items.length) {
                pesan.textContent = 'Belum ada pembayaran yang menunggu verifikasi.';
                return;
            }

            pesan.textContent = `${items.length} pembayaran menunggu verifikasi.`;

            items.forEach(item => {
                const tr = document.createElement('tr');

                tr.append(
                    buatSel(item.kode_transaksi),
                    buatSel(item.nama_pelanggan),
                    buatSel(item.metode.toUpperCase()),
                    buatSel(item.penyedia_pembayaran || 'Tidak tercatat'),
                    buatSel(formatRupiah(item.jumlah_bayar)),
                    buatSel(item.tanggal_konfirmasi || '-')
                );

                const bukti = document.createElement('td');

                if (item.ada_bukti && item.url_bukti) {
                    const link = document.createElement('a');
                    link.href = `../../api/pembayaran/${item.url_bukti}`;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = 'Lihat Bukti';
                    bukti.appendChild(link);
                } else {
                    bukti.textContent = 'Tidak ada bukti';
                }

                tr.appendChild(bukti);
                tr.appendChild(buatSel(
                    item.status_verifikasi === 'menunggu'
                        ? 'Menunggu verifikasi'
                        : item.status_verifikasi
                ));

                const aksi = document.createElement('td');

                const setuju = document.createElement('button');
                setuju.type = 'button';
                setuju.textContent = 'Setujui';
                setuju.className = 'action-btn approve-btn';
                setuju.disabled = !item.ada_bukti;
                setuju.title = item.ada_bukti
                    ? 'Setujui setelah memastikan pembayaran diterima'
                    : 'Tidak dapat disetujui karena bukti pembayaran belum tersedia';

                const tolak = document.createElement('button');
                tolak.type = 'button';
                tolak.textContent = 'Tolak';
                tolak.className = 'action-btn reject-btn';

                setuju.addEventListener('click', event => {
                    prosesVerifikasi(item.id_pembayaran, 'disetujui', event.currentTarget);
                });

                tolak.addEventListener('click', event => {
                    prosesVerifikasi(item.id_pembayaran, 'ditolak', event.currentTarget);
                });

                const grup = document.createElement('div');
                grup.className = 'action-group';
                grup.append(setuju, tolak);
                aksi.appendChild(grup);
                tr.appendChild(aksi);

                tbody.appendChild(tr);
            });

        } catch (error) {
            pesan.textContent = error.message;
            console.error(error);
        }
    }

    async function prosesVerifikasi(id, keputusan, tombol) {
        let catatan = '';

        if (keputusan === 'disetujui') {
            if (!await window.sportshopNotifications.confirm(
                'Yakin pembayaran sudah diterima dan ingin menyetujuinya?',
                { confirmText: 'Setujui pembayaran' }
            )) {
                return;
            }
        } else {
            catatan = await window.sportshopNotifications.prompt(
                'Masukkan alasan penolakan:'
            );

            if (catatan === null || !catatan.trim()) {
                window.sportshopNotifications.toast('Alasan penolakan wajib diisi.');
                return;
            }
        }

        const selesaiTombol = window.sportshopLoading.button(
            tombol,
            keputusan === 'disetujui' ? 'Menyetujui...' : 'Menolak...'
        );
        const selesaiOverlay = window.sportshopLoading.overlay(
            'Status pembayaran sedang diperbarui...'
        );

        try {
            const response = await fetch(API_VERIFIKASI, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_pembayaran: id,
                    keputusan,
                    catatan
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Verifikasi gagal.');
            }

            window.sportshopNotifications.toast(hasil.pesan);
            await muatPembayaran();

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
            console.error(error);
        } finally {
            await Promise.all([selesaiTombol(), selesaiOverlay()]);
        }
    }

    muatPembayaran();
});
