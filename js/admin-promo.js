const API_PROMO = '../../api/promo/';
const API = '../../api/';

const formPromo = document.getElementById('promoForm');
const namaPromo = document.getElementById('namaPromo');
const deskripsiPromo = document.getElementById('deskripsiPromo');
const targetTipe = document.getElementById('targetTipe');
const kategoriGroup = document.getElementById('kategoriPromoGroup');
const kategoriPromo = document.getElementById('kategoriPromo');
const produkGroup = document.getElementById('produkPromoGroup');
const produkPromo = document.getElementById('produkPromo');
const diskonPromo = document.getElementById('diskon');
const tanggalMulai = document.getElementById('tanggalMulai');
const tanggalSelesai = document.getElementById('tanggalSelesai');
const tabelPromo = document.getElementById('promoTableBody');
const tombolSimpan = document.getElementById('simpanPromoBtn');
const tombolBatalEdit = document.getElementById('batalEditPromoBtn');

let promoSedangDiedit = null;
let daftarPromo = new Map();

function tampilPesan(pesan) {
    window.sportshopNotifications.toast(pesan);
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, karakter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[karakter]);
}

function formatTanggal(tanggal) {
    if (!tanggal) return '-';

    const [tahun, bulan, hari] = tanggal.split('-');
    return `${hari}/${bulan}/${tahun}`;
}

async function ambilData(url, opsi = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...opsi
    });
    const hasil = await response.json();

    if (!response.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || 'Permintaan promo gagal.');
    }

    return hasil.data;
}

function aturTargetPromo() {
    const targetKategori = targetTipe.value === 'kategori';
    const targetProduk = targetTipe.value === 'produk';

    kategoriGroup.hidden = !targetKategori;
    kategoriPromo.disabled = !targetKategori;
    kategoriPromo.required = targetKategori;

    produkGroup.hidden = !targetProduk;
    produkPromo.disabled = !targetProduk;
    produkPromo.required = targetProduk;
}

async function muatTargetPromo() {
    try {
        const [kategori, produk] = await Promise.all([
            ambilData(`${API}kategori/list.php`),
            ambilData(`${API}produk/list.php`)
        ]);

        if (!Array.isArray(kategori) || !Array.isArray(produk)) {
            throw new Error('Format data kategori atau produk tidak valid.');
        }

        kategoriPromo.replaceChildren(new Option('Pilih kategori', ''));
        kategori.forEach(item => {
            const option = new Option(item.nama_kategori, item.id_kategori);
            kategoriPromo.add(option);
        });

        produkPromo.replaceChildren();
        produk
            .filter(item => item.status === 'ready')
            .forEach(item => {
                const option = new Option(item.nama_produk, item.id_produk);
                produkPromo.add(option);
            });
    } catch (error) {
        console.error('Gagal memuat target promo:', error);
        tampilPesan(error.message);
    }
}

function labelTarget(promo) {
    if (promo.target_tipe === 'kategori') {
        return `Kategori: ${promo.nama_target}`;
    }
    if (promo.target_tipe === 'produk') {
        return `Produk: ${promo.nama_target}`;
    }
    return 'Semua produk';
}

function kelasStatus(status) {
    const kelas = {
        Aktif: 'status-aktif',
        Terjadwal: 'status-terjadwal',
        Berakhir: 'status-berakhir',
        Nonaktif: 'status-nonaktif'
    };
    return kelas[status] || 'status-nonaktif';
}

async function muatDaftarPromo() {
    try {
        const data = await ambilData(`${API_PROMO}daftar.php`);
        const items = Array.isArray(data.items) ? data.items : [];
        daftarPromo = new Map(items.map(promo => [Number(promo.id_promo), promo]));

        if (items.length === 0) {
            tabelPromo.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-row">Belum ada promo.</td>
                </tr>
            `;
            return;
        }

        tabelPromo.innerHTML = items.map(promo => {
            const id = Number(promo.id_promo);
            const status = String(promo.status_periode || 'Nonaktif');
            const statusAksi = promo.status === 'aktif' ? 'nonaktif' : 'aktif';
            const labelAksi = statusAksi === 'aktif' ? 'Aktifkan' : 'Nonaktifkan';
            const keterangan = promo.deskripsi_promo
                ? `<small>${escapeHTML(promo.deskripsi_promo)}</small>`
                : '';

            return `
                <tr>
                    <td class="promo-name-cell">
                        <strong>${escapeHTML(promo.nama_promo)}</strong>
                        <small>${escapeHTML(labelTarget(promo))}</small>
                        ${keterangan}
                    </td>
                    <td>${Number(promo.diskon).toLocaleString('id-ID')}%</td>
                    <td>${formatTanggal(promo.tanggal_mulai)} – ${formatTanggal(promo.tanggal_selesai)}</td>
                    <td><span class="promo-status ${kelasStatus(status)}">${escapeHTML(status)}</span></td>
                    <td>
                        <div class="promo-actions">
                            <button type="button" class="promo-action-btn"
                                data-action="edit" data-id="${id}">Edit</button>
                            <button type="button" class="promo-action-btn"
                                data-action="status" data-status="${statusAksi}" data-id="${id}">
                                ${labelAksi}
                            </button>
                            <button type="button" class="promo-action-btn danger"
                                data-action="delete" data-id="${id}">Hapus</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('Gagal memuat daftar promo:', error);
        tabelPromo.innerHTML = `
            <tr>
                <td colspan="5" class="empty-row">${escapeHTML(error.message)}</td>
            </tr>
        `;
    }
}

function resetFormPromo() {
    promoSedangDiedit = null;
    formPromo.reset();
    produkPromo.querySelectorAll('option').forEach(option => {
        option.selected = false;
    });
    tombolSimpan.textContent = 'SIMPAN PROMO';
    tombolBatalEdit.hidden = true;
    aturTargetPromo();
}

function mulaiEditPromo(promo) {
    promoSedangDiedit = Number(promo.id_promo);
    namaPromo.value = promo.nama_promo || '';
    deskripsiPromo.value = promo.deskripsi_promo || '';
    targetTipe.value = promo.target_tipe;
    aturTargetPromo();

    if (promo.target_tipe === 'kategori') {
        kategoriPromo.value = String(promo.target_id || '');
    } else if (promo.target_tipe === 'produk') {
        const selected = new Set((promo.target_ids || []).map(String));
        produkPromo.querySelectorAll('option').forEach(option => {
            option.selected = selected.has(option.value);
        });
    }

    diskonPromo.value = promo.diskon;
    tanggalMulai.value = promo.tanggal_mulai;
    tanggalSelesai.value = promo.tanggal_selesai;
    tombolSimpan.textContent = 'PERBARUI PROMO';
    tombolBatalEdit.hidden = false;
    formPromo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    namaPromo.focus({ preventScroll: true });
}

function dataFormPromo() {
    const data = {
        nama_promo: namaPromo.value.trim(),
        deskripsi_promo: deskripsiPromo.value.trim(),
        target_tipe: targetTipe.value,
        target_id: null,
        target_ids: [],
        diskon: Number(diskonPromo.value),
        tanggal_mulai: tanggalMulai.value,
        tanggal_selesai: tanggalSelesai.value
    };

    if (data.target_tipe === 'kategori') {
        data.target_id = Number(kategoriPromo.value);
    } else if (data.target_tipe === 'produk') {
        data.target_ids = Array.from(produkPromo.selectedOptions)
            .map(option => Number(option.value));
    }

    return data;
}

formPromo.addEventListener('submit', async event => {
    event.preventDefault();

    if (!formPromo.reportValidity()) return;

    const data = dataFormPromo();
    if (data.tanggal_selesai < data.tanggal_mulai) {
        tanggalSelesai.setCustomValidity(
            'Tanggal selesai tidak boleh sebelum tanggal mulai.'
        );
        tanggalSelesai.reportValidity();
        tanggalSelesai.setCustomValidity('');
        return;
    }

    if (data.target_tipe === 'produk' && data.target_ids.length === 0) {
        tampilPesan('Pilih satu atau beberapa produk untuk promo ini.');
        produkPromo.focus();
        return;
    }

    const selesaiLoading = window.sportshopLoading.button(
        tombolSimpan,
        'Menyimpan promo...'
    );
    let berhasil = false;

    try {
        const url = promoSedangDiedit
            ? `${API_PROMO}ubah.php`
            : `${API_PROMO}tambah.php`;
        if (promoSedangDiedit) {
            data.id_promo = promoSedangDiedit;
        }

        const hasil = await ambilData(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        tampilPesan(hasil?.pesan || (
            promoSedangDiedit ? 'Promo berhasil diperbarui.' : 'Promo berhasil disimpan.'
        ));
        berhasil = true;
        resetFormPromo();
        await muatDaftarPromo();
    } catch (error) {
        console.error('Gagal menyimpan promo:', error);
        tampilPesan(error.message);
    } finally {
        await selesaiLoading();
        if (berhasil) {
            tombolSimpan.disabled = false;
            tombolSimpan.textContent = 'SIMPAN PROMO';
        }
    }
});

tombolBatalEdit.addEventListener('click', resetFormPromo);
targetTipe.addEventListener('change', aturTargetPromo);

tabelPromo.addEventListener('click', async event => {
    const tombol = event.target.closest('button[data-action]');
    if (!tombol) return;

    const id = Number(tombol.dataset.id);
    const promo = daftarPromo.get(id);
    const aksi = tombol.dataset.action;

    if (!promo || !Number.isInteger(id) || id <= 0) {
        tampilPesan('Data promo tidak ditemukan. Muat ulang daftar promo.');
        return;
    }

    if (aksi === 'edit') {
        mulaiEditPromo(promo);
        return;
    }

    if (
        aksi === 'delete' &&
        !await window.sportshopNotifications.confirm(
            `Hapus promo "${promo.nama_promo}"? Tindakan ini tidak dapat dibatalkan.`,
            { danger: true, confirmText: 'Hapus promo' }
        )
    ) {
        return;
    }

    const endpoint = aksi === 'delete'
        ? `${API_PROMO}hapus.php`
        : `${API_PROMO}ubah-status.php`;
    const body = aksi === 'delete'
        ? { id_promo: id }
        : { id_promo: id, status: tombol.dataset.status };

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Memproses promo...'
    );

    try {
        const hasil = await ambilData(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        tampilPesan(hasil?.pesan || 'Perubahan promo berhasil disimpan.');
        await muatDaftarPromo();
    } catch (error) {
        console.error('Gagal mengelola promo:', error);
        tampilPesan(error.message);
    } finally {
        await selesaiLoading();
    }
});

async function mulaiPromo() {
    aturTargetPromo();
    await Promise.all([
        muatTargetPromo(),
        muatDaftarPromo()
    ]);
}

mulaiPromo();
