document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('aduanHistoryList');
    if (!container) return;

    async function muatAduan() {
        container.innerHTML = '<p>Memuat riwayat aduan...</p>';

        try {
            const response = await fetch('../../api/aduan/riwayat.php', {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal memuat aduan.');
            }

            const items = hasil.data.items || [];

            if (!items.length) {
                container.innerHTML = '<p>Belum ada riwayat aduan.</p>';
                return;
            }

            container.innerHTML = items.map(item => `
                <article class="retur-history-card">
                    <div class="retur-history-header">
                        <strong>${escapeHTML(item.kode_transaksi || 'Aduan umum')}</strong>
                        <span>${item.status === 'dibalas' ? 'Dibalas' : 'Menunggu'}</span>
                    </div>
                    <div class="retur-history-body">
                        <h3>${escapeHTML(item.nama_produk || 'Aduan umum')}</h3>
                        <p>${escapeHTML(item.isi_aduan)}</p>
                        <div class="retur-admin-note">
                            <strong>Tanggapan Admin</strong>
                            <p>${escapeHTML(item.tanggapan_admin || 'Belum ada tanggapan.')}</p>
                        </div>
                    </div>
                </article>
            `).join('');

        } catch (error) {
            container.innerHTML = `<p>Gagal memuat aduan: ${escapeHTML(error.message)}</p>`;
        }
    }

    function escapeHTML(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;',
            '"': '&quot;', "'": '&#039;'
        })[karakter]);
    }

    window.muatRiwayatAduan = muatAduan;

    muatAduan();
});