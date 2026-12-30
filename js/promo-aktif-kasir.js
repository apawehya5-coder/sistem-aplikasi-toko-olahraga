const API_PROMO = '../../api/kasir/daftar-promo.php';

const tabelPromo = document.getElementById('tabelPromo');
const jumlahPromo = document.getElementById('jumlahPromo');
const btnRefresh = document.getElementById('btnRefresh');

function escapeHTML(teks) {
    return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[karakter]);
}

function formatTanggal(tanggal) {
    if (!tanggal) return '-';

    const bagian = tanggal.split('-');

    if (bagian.length !== 3) return tanggal;

    return `${bagian[2]}-${bagian[1]}-${bagian[0]}`;
}

async function muatPromo() {
    tabelPromo.innerHTML = `
        <tr><td colspan="6">Memuat promo...</td></tr>
    `;

    try {
        const response = await fetch(API_PROMO, {
            credentials: 'same-origin'
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil promo.');
        }

        const daftar = hasil.data.items || [];

        if (daftar.length === 0) {
            tabelPromo.innerHTML = `
                <tr>
                    <td colspan="6">Belum ada promo aktif.</td>
                </tr>
            `;
        } else {
            tabelPromo.innerHTML = daftar.map(promo => `
                <tr>
                    <td>${escapeHTML(promo.nama_promo)}</td>
                    <td>${escapeHTML(promo.nama_target)}</td>
                    <td>${Number(promo.diskon)}%</td>
                    <td>${escapeHTML(promo.berlaku_untuk)}</td>
                    <td>${formatTanggal(promo.tanggal_mulai)}</td>
                    <td>${formatTanggal(promo.tanggal_selesai)}</td>
                </tr>
            `).join('');
        }

        jumlahPromo.textContent =
            `Menampilkan ${daftar.length} promo aktif.`;

    } catch (error) {
        tabelPromo.innerHTML = `
            <tr>
                <td colspan="6">${escapeHTML(error.message)}</td>
            </tr>
        `;

        jumlahPromo.textContent = 'Gagal memuat promo.';
    }
}

btnRefresh.addEventListener('click', muatPromo);

muatPromo();
