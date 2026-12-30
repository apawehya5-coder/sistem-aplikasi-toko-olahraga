document.addEventListener('DOMContentLoaded', () => {
    const API_RETUR = '../../api/retur/';
    const returTableBody = document.getElementById('returTableBody');

    // Mencegah teks dari database dianggap sebagai HTML.
    function escapeHTML(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function urlBuktiRetur(path) {
    const namaFile = String(path || '')
        .replace(/\\/g, '/')
        .split('/')
        .pop();

    if (!namaFile) return '';

    return `../../uploads/retur/${encodeURIComponent(namaFile)}`;
}

    function formatStatus(status) {
        const label = {
            menunggu: 'Menunggu',
            disetujui: 'Disetujui',
            ditolak: 'Ditolak'
        };

        return label[status] || status;
    }

    // Mengambil data retur dari database.
    async function muatRetur() {
        returTableBody.innerHTML = `
            <tr><td colspan="6">Memuat data retur...</td></tr>
        `;

        try {
            const response = await fetch(API_RETUR + 'daftar.php', {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal memuat retur.');
            }

            const daftar = hasil.data.items;

            if (!daftar.length) {
                returTableBody.innerHTML = `
                    <tr>
                        <td colspan="6">Belum ada pengajuan retur.</td>
                    </tr>
                `;
                return;
            }

            returTableBody.innerHTML = daftar.map(retur => `
                <tr>
                    <td>${escapeHTML(retur.kode_transaksi)}</td>
                    <td>${escapeHTML(retur.nama_pelanggan)}</td>
                    <td>${escapeHTML(retur.nama_produk)}</td>
                    
                    <td>
    <div>${escapeHTML(retur.alasan)}</div>

    ${
        retur.bukti_retur
        ? `<a href="${urlBuktiRetur(retur.bukti_retur)}"
              target="_blank"
              rel="noopener noreferrer">
              Lihat Bukti Foto
           </a>`
        : '<span>Tidak ada bukti</span>'
    }
</td>

                    <td>
                        <span class="status-badge status-${escapeHTML(retur.status)}">
                            ${escapeHTML(formatStatus(retur.status))}
                        </span>
                    </td>
                    <td>
                        ${
                            retur.status === 'menunggu'
                            ? `
                                <div class="action-group">
                                    <button class="action-btn approve-btn"
                                        data-id="${Number(retur.id_retur)}"
                                        data-keputusan="disetujui">
                                        Setujui
                                    </button>
                                    <button class="action-btn reject-btn"
                                        data-id="${Number(retur.id_retur)}"
                                        data-keputusan="ditolak">
                                        Tolak
                                    </button>
                                </div>
                            `
                            : 'Selesai diproses'
                        }
                    </td>
                </tr>
            `).join('');

        } catch (error) {
            returTableBody.innerHTML = `
                <tr>
                    <td colspan="6">${escapeHTML(error.message)}</td>
                </tr>
            `;
        }
    }

    // Menangani tombol Setujui dan Tolak.
    returTableBody.addEventListener('click', async event => {
        const tombol = event.target.closest('[data-keputusan]');

        if (!tombol) return;

        const id = Number(tombol.dataset.id);
        const keputusan = tombol.dataset.keputusan;

        const catatan = await window.sportshopNotifications.prompt(
            keputusan === 'disetujui'
                ? 'Masukkan catatan persetujuan:'
                : 'Masukkan alasan penolakan:',
            { submitText: 'Lanjutkan' }
        );

        if (catatan === null) return;

        if (!catatan.trim()) {
            window.sportshopNotifications.toast('Catatan admin wajib diisi.');
            return;
        }

        if (!await window.sportshopNotifications.confirm(
            `Yakin ingin ${keputusan} pengajuan retur ini?`,
            { confirmText: 'Konfirmasi' }
        )) {
            return;
        }

        const selesaiTombol = window.sportshopLoading.button(
            tombol,
            keputusan === 'disetujui' ? 'Menyetujui retur...' : 'Menolak retur...'
        );
        const selesaiOverlay = window.sportshopLoading.overlay(
            'Pengajuan retur sedang diproses...'
        );

        try {
            const response = await fetch(API_RETUR + 'proses.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_retur: id,
                    keputusan: keputusan,
                    catatan_admin: catatan.trim()
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal memproses retur.');
            }

            window.sportshopNotifications.toast(hasil.pesan);
            await muatRetur();

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
        } finally {
            await Promise.all([selesaiTombol(), selesaiOverlay()]);
        }
    });

    // Muat data saat halaman dibuka.
    muatRetur();
});
