const API_DAFTAR = '../../api/keuangan/daftar-pemasukan.php';
const API_SIMPAN = '../../api/keuangan/simpan-pemasukan.php';
const API_UBAH = '../../api/keuangan/ubah-pemasukan.php';

const form = document.getElementById('formPemasukan');
const tabel = document.getElementById('tabelPemasukan');
const totalElement = document.getElementById('totalPemasukan');
const jumlahElement = document.getElementById('jumlahCatatan');
const kategoriSelect = document.getElementById('kategoriPemasukan');
const tombolSimpan = form.querySelector('button[type="submit"]');
const tombolBatal = document.getElementById('batalEdit');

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

const labelKategori = (kategori) => {
    if (kategori === 'laba') return 'Laba (catatan lama)';
    if (kategori === 'penjualan stok barang') {
        return 'Penjualan stok barang (catatan lama)';
    }
    return 'Pendapatan lain';
};

async function muatPemasukan() {
    try {
        const response = await fetch(API_DAFTAR);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal memuat pemasukan.');
        }

        const items = hasil.data.items;
        let total = 0;

        tabel.innerHTML = '';

        if (items.length === 0) {
            tabel.innerHTML = `
                <tr>
                    <td colspan="5">Belum ada data pemasukan.</td>
                </tr>
            `;
        }

        items.forEach((item) => {
            if (item.kategori_pemasukan === 'pendapatan lain') {
                total += Number(item.jumlah);
            }

            const baris = document.createElement('tr');

            const data = [
                formatTanggal(item.tanggal),
                labelKategori(item.kategori_pemasukan),
                item.keterangan || '-',
                formatRupiah(item.jumlah)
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
            tombolUbah.dataset.id = item.id_pemasukan;

            tdAksi.appendChild(tombolUbah);
            baris.appendChild(tdAksi);
            tabel.appendChild(baris);
        });

        totalElement.textContent = formatRupiah(total);
        jumlahElement.textContent = items.length;

    } catch (error) {
        console.error('Gagal memuat pemasukan:', error);

        tabel.innerHTML = `
            <tr>
                <td colspan="5">Gagal memuat data pemasukan.</td>
            </tr>
        `;
    }
}

function batalEdit() {
    form.reset();
    idSedangDiedit = null;
    kategoriSelect.querySelectorAll('[data-kategori-lama]').forEach(option => option.remove());

    tombolSimpan.textContent = 'SIMPAN PEMASUKAN';
    tombolBatal.hidden = true;
}

tombolBatal.addEventListener('click', batalEdit);

// Klik tombol Ubah
tabel.addEventListener('click', async (event) => {
    const tombol = event.target.closest('.finance-edit');

    if (!tombol) return;

    const id = tombol.dataset.id;

    try {
        const response = await fetch(API_DAFTAR);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan);
        }

        const item = hasil.data.items.find(
            data => String(data.id_pemasukan) === String(id)
        );

        if (!item) {
            throw new Error('Data pemasukan tidak ditemukan.');
        }

        idSedangDiedit = item.id_pemasukan;

        document.getElementById('tanggalPemasukan').value = item.tanggal;
        if (
            item.kategori_pemasukan !== 'pendapatan lain' &&
            !Array.from(kategoriSelect.options).some(
                option => option.value === item.kategori_pemasukan
            )
        ) {
            const option = document.createElement('option');
            option.value = item.kategori_pemasukan;
            option.textContent = `${labelKategori(item.kategori_pemasukan)} (catatan lama)`;
            option.dataset.kategoriLama = 'true';
            kategoriSelect.appendChild(option);
        }
        kategoriSelect.value = item.kategori_pemasukan;
        document.getElementById('keteranganPemasukan').value = item.keterangan;
        document.getElementById('jumlahPemasukan').value = item.jumlah;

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

// Simpan pemasukan atau perubahan
form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const data = {
        tanggal: document.getElementById('tanggalPemasukan').value,
        kategori_pemasukan: document.getElementById('kategoriPemasukan').value,
        keterangan: document.getElementById('keteranganPemasukan').value.trim(),
        jumlah: Number(document.getElementById('jumlahPemasukan').value)
    };

    const sedangEdit = idSedangDiedit !== null;

    if (sedangEdit) {
        data.id_pemasukan = idSedangDiedit;
    }

    const selesaiLoading = window.sportshopLoading.button(
        tombolSimpan,
        sedangEdit ? 'Memperbarui pemasukan...' : 'Menyimpan pemasukan...'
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
            throw new Error(hasil.pesan || 'Gagal menyimpan pemasukan.');
        }

        window.sportshopNotifications.toast(sedangEdit
            ? 'Pemasukan berhasil diperbarui!'
            : 'Pemasukan berhasil disimpan!'
        );

        berhasil = true;
        batalEdit();

        await muatPemasukan();

    } catch (error) {
        console.error('Gagal menyimpan pemasukan:', error);
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
        if (berhasil) {
            tombolSimpan.disabled = false;
            tombolSimpan.textContent = 'SIMPAN PEMASUKAN';
        }
    }
});

muatPemasukan();
