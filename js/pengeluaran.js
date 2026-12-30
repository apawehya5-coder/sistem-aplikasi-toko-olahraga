const API_DAFTAR = '../../api/keuangan/daftar-pengeluaran.php';
const API_SIMPAN = '../../api/keuangan/simpan-pengeluaran.php';
const API_UBAH = '../../api/keuangan/ubah-pengeluaran.php';

const form = document.getElementById('formPengeluaran');
const tabel = document.getElementById('tabelPengeluaran');
const totalElement = document.getElementById('totalPengeluaran');
const jumlahElement = document.getElementById('jumlahCatatanPengeluaran');
const tombolSimpan = form.querySelector('button[type="submit"]');
const tombolBatal = document.getElementById('tombolBatalEdit');

let idSedangDiedit = null;

const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(angka) || 0);
};

const formatTanggal = (tanggal) => {
    const [tahun, bulan, hari] = tanggal.split('-');
    return `${hari}/${bulan}/${tahun}`;
};

async function muatPengeluaran() {
    try {
        const response = await fetch(API_DAFTAR);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat pengeluaran.');
        }

        const items = hasil.data.items;
        let total = 0;

        tabel.innerHTML = '';

        if (items.length === 0) {
            tabel.innerHTML = `
                <tr>
                    <td colspan="6">Belum ada data pengeluaran.</td>
                </tr>
            `;
        }

        items.forEach((item) => {
            total += Number(item.jumlah);

            const baris = document.createElement('tr');

            const data = [
                formatTanggal(item.tanggal),
                item.kategori_pengeluaran,
                item.keterangan || '-',
                formatRupiah(item.jumlah),
                item.nama_petugas || '-'
            ];

            data.forEach((nilai) => {
                const td = document.createElement('td');
                td.textContent = nilai;
                baris.appendChild(td);
            });

            const tdAksi = document.createElement('td');
            const tombolUbah = document.createElement('button');

            tombolUbah.type = 'button';
            tombolUbah.className = 'finance-edit';
            tombolUbah.textContent = 'Ubah';
            tombolUbah.dataset.id = item.id_pengeluaran;

            tdAksi.appendChild(tombolUbah);
            baris.appendChild(tdAksi);
            tabel.appendChild(baris);
        });

        totalElement.textContent = formatRupiah(total);
        jumlahElement.textContent = items.length;

    } catch (error) {
        console.error('Gagal memuat pengeluaran:', error);

        tabel.innerHTML = `
            <tr>
                <td colspan="6">Gagal memuat data pengeluaran.</td>
            </tr>
        `;
    }
}

// Batal edit
function batalEdit() {
    form.reset();
    idSedangDiedit = null;

    tombolSimpan.textContent = 'SIMPAN PENGELUARAN';
    tombolBatal.hidden = true;
}

tombolBatal.addEventListener('click', batalEdit);

// Klik tombol Ubah
tabel.addEventListener('click', async (event) => {
    const tombol = event.target.closest('.finance-edit');

    if (!tombol) return;

    try {
        const response = await fetch(API_DAFTAR);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil data.');
        }

        const item = hasil.data.items.find(
            data => String(data.id_pengeluaran) === tombol.dataset.id
        );

        if (!item) {
            throw new Error('Data pengeluaran tidak ditemukan.');
        }

        idSedangDiedit = item.id_pengeluaran;

        document.getElementById('tanggalPengeluaran').value = item.tanggal;
        document.getElementById('kategoriPengeluaran').value = item.kategori_pengeluaran;
        document.getElementById('keteranganPengeluaran').value = item.keterangan;
        document.getElementById('jumlahPengeluaran').value = item.jumlah;

        tombolSimpan.textContent = 'SIMPAN PERUBAHAN';
        tombolBatal.hidden = false;

        form.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    }
});

// Simpan pengeluaran atau perubahan
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const sedangEdit = idSedangDiedit !== null;

    const data = {
        tanggal: document.getElementById('tanggalPengeluaran').value,
        kategori_pengeluaran: document.getElementById('kategoriPengeluaran').value,
        keterangan: document.getElementById('keteranganPengeluaran').value.trim(),
        jumlah: Number(document.getElementById('jumlahPengeluaran').value)
    };

    if (sedangEdit) {
        data.id_pengeluaran = idSedangDiedit;
    }

    const selesaiLoading = window.sportshopLoading.button(
        tombolSimpan,
        sedangEdit ? 'Memperbarui pengeluaran...' : 'Menyimpan pengeluaran...'
    );
    let berhasil = false;
    try {
        const response = await fetch(
            sedangEdit ? API_UBAH : API_SIMPAN,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal menyimpan pengeluaran.');
        }

        window.sportshopNotifications.toast(sedangEdit
            ? 'Pengeluaran berhasil diperbarui!'
            : 'Pengeluaran berhasil disimpan!'
        );

        berhasil = true;
        batalEdit();
        await muatPengeluaran();

    } catch (error) {
        console.error('Gagal menyimpan pengeluaran:', error);
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
        if (berhasil) {
            tombolSimpan.disabled = false;
            tombolSimpan.textContent = 'SIMPAN PENGELUARAN';
        }
    }
});

muatPengeluaran();
