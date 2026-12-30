document.addEventListener('DOMContentLoaded', () => {
    const API = '../../api/aduan/';

    const tabelAduan = document.getElementById('aduanTableBody');
    const formBalasan = document.getElementById('replyForm');
    const idAduanInput = document.getElementById('replyComplaintId');
    const teksBalasan = document.getElementById('replyText');

    if (!tabelAduan || !formBalasan) return;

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

    // Memuat daftar aduan dari database.
    async function muatAduan() {
        tabelAduan.innerHTML = `
            <tr>
                <td colspan="5">Memuat data aduan...</td>
            </tr>
        `;

        try {
            const response = await fetch(API + 'daftar.php', {
                method: 'GET',
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal memuat aduan.');
            }

            const daftar = hasil.data.items || [];

            if (daftar.length === 0) {
                tabelAduan.innerHTML = `
                    <tr>
                        <td colspan="5">Belum ada aduan pelanggan.</td>
                    </tr>
                `;
                return;
            }

            tabelAduan.innerHTML = daftar.map(aduan => {
                const sudahDibalas = aduan.status === 'dibalas';

                const statusHTML = sudahDibalas
                    ? '<span class="status-badge status-dibalas">Dibalas</span>'
                    : '<span class="status-badge status-menunggu">Menunggu</span>';

                const tombolHTML = sudahDibalas
                    ? `<button type="button"
                        class="action-btn detail-btn"
                        data-aksi="lihat"
                        data-id="${Number(aduan.id_aduan)}">
                        Lihat
                       </button>`
                    : `<button type="button"
                        class="action-btn reply-btn"
                        data-aksi="tanggapi"
                        data-id="${Number(aduan.id_aduan)}">
                        Tanggapi
                       </button>`;

                return `
                    <tr>
                        <td>${escapeHTML(aduan.nama_pelanggan)}</td>
                        <td>${escapeHTML(aduan.nama_produk || 'Aduan umum')}</td>
                        <td>${escapeHTML(aduan.isi_aduan)}</td>
                        <td>${statusHTML}</td>
                        <td>${tombolHTML}</td>
                    </tr>
                `;
            }).join('');

        } catch (error) {
            tabelAduan.innerHTML = `
                <tr>
                    <td colspan="5">${escapeHTML(error.message)}</td>
                </tr>
            `;
            console.error('Kesalahan memuat aduan:', error);
        }
    }

    // Tombol Tanggapi dan Lihat.
    tabelAduan.addEventListener('click', async event => {
        const tombol = event.target.closest('button[data-aksi]');
        if (!tombol) return;

        const id = tombol.dataset.id;
        const aksi = tombol.dataset.aksi;

        if (aksi === 'tanggapi') {
            idAduanInput.value = id;
            teksBalasan.value = '';

            teksBalasan.focus();
            document.querySelector('.response-section')
                ?.scrollIntoView({ behavior: 'smooth' });

            return;
        }

        if (aksi === 'lihat') {
            try {
                const response = await fetch(API + 'daftar.php', {
                    credentials: 'same-origin'
                });

                const hasil = await response.json();

                if (!response.ok || !hasil.sukses) {
                    throw new Error(hasil.pesan);
                }

                const aduan = hasil.data.items.find(
                    item => Number(item.id_aduan) === Number(id)
                );

                if (!aduan) {
                    throw new Error('Data aduan tidak ditemukan.');
                }

                window.sportshopNotifications.toast(
                    'Tanggapan Admin:\n\n' +
                    (aduan.tanggapan_admin || 'Belum ada tanggapan.')
                );

            } catch (error) {
                window.sportshopNotifications.toast(error.message);
            }
        }
    });

    // Mengirim tanggapan admin.
    formBalasan.addEventListener('submit', async event => {
        event.preventDefault();

        const id = Number(idAduanInput.value);
        const tanggapan = teksBalasan.value.trim();

        if (!id) {
            window.sportshopNotifications.toast('Pilih aduan yang ingin ditanggapi terlebih dahulu.');
            return;
        }

        if (!tanggapan) {
            window.sportshopNotifications.toast('Tanggapan tidak boleh kosong.');
            return;
        }

        const tombolKirim = formBalasan.querySelector(
            'button[type="submit"]'
        );

        const selesaiLoading = window.sportshopLoading.button(
            tombolKirim,
            'Mengirim tanggapan...'
        );

        try {
            const response = await fetch(API + 'balas.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_aduan: id,
                    tanggapan_admin: tanggapan
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengirim tanggapan.');
            }

            window.sportshopNotifications.toast('Tanggapan berhasil dikirim.');

            formBalasan.reset();
            idAduanInput.value = '';

            await muatAduan();

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
        } finally {
            await selesaiLoading();
        }
    });

    muatAduan();
});
