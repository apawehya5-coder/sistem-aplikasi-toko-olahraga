document.addEventListener('DOMContentLoaded', () => {
    const API = '../../api/retur/riwayat.php';
    const container = document.getElementById('returHistoryList');

    if (!container) return;

    function escapeHTML(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function rupiah(nilai) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(nilai) || 0);
    }

    function tanggal(nilai) {
        if (!nilai) return '-';

        return new Date(nilai).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    function statusHTML(status) {
        const daftar = {
            menunggu: ['Menunggu', 'menunggu'],
            disetujui: ['Disetujui', 'disetujui'],
            ditolak: ['Ditolak', 'ditolak']
        };

        const [label, kelas] = daftar[status] || [status, 'menunggu'];

        return `
            <span class="retur-status retur-${kelas}">
                ${escapeHTML(label)}
            </span>
        `;
    }

    async function muatRiwayatRetur() {
        container.innerHTML = '<p>Memuat riwayat retur...</p>';

        try {
            const response = await fetch(API, {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal memuat riwayat retur.');
            }

            const items = hasil.data.items || [];

            if (items.length === 0) {
                container.innerHTML = `
                    <div class="retur-empty">
                        <p>Belum ada pengajuan retur.</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = items.map(item => `
                <article class="retur-history-card">
                    <div class="retur-history-header">
                        <div>
                            <strong>${escapeHTML(item.kode_transaksi)}</strong>
                            <small>
                                Diajukan: ${tanggal(item.tanggal_pengajuan)}
                            </small>
                        </div>
                        ${statusHTML(item.status)}
                    </div>

                    <div class="retur-history-body">
                        <h3>${escapeHTML(item.nama_produk)}</h3>

                        <p>
                            Jumlah: ${Number(item.jumlah)} produk
                        </p>

                        <p>
                            Alasan: ${escapeHTML(item.alasan)}
                        </p>

                        ${
                            item.keterangan
                            ? `<p>Keterangan: ${escapeHTML(item.keterangan)}</p>`
                            : ''
                        }

                        ${
    item.bukti_retur
    ? `
        <a
            href="../../${item.bukti_retur.split('/').map(encodeURIComponent).join('/')}"
            target="_blank"
            rel="noopener noreferrer">
            Lihat Bukti Retur
        </a>
    `
    : ''
}

                        <div class="retur-admin-note">
                            <strong>Catatan Admin</strong>
                            <p>
                                ${item.catatan_admin
                                    ? escapeHTML(item.catatan_admin)
                                    : 'Belum ada catatan dari admin.'}
                            </p>
                        </div>

                        ${
                            item.tanggal_diproses
                            ? `<small>Diproses: ${tanggal(item.tanggal_diproses)}</small>`
                            : ''
                        }
                    </div>
                </article>
            `).join('');

        } catch (error) {
            console.error('Gagal memuat riwayat retur:', error);
            container.innerHTML = `
                <p>Gagal memuat riwayat retur: ${escapeHTML(error.message)}</p>
            `;
        }
    }

    window.muatRiwayatRetur = muatRiwayatRetur;

    muatRiwayatRetur();
});