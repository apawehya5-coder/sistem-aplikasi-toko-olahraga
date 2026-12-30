document.addEventListener('DOMContentLoaded', () => {
    const API = '../../api/profil/';

    // Elemen profil
    const profileForm = document.getElementById('profileForm');
    const nama = document.getElementById('nama');
    const username = document.getElementById('username');
    const email = document.getElementById('email');
    const noTelp = document.getElementById('no_hp');

    // Elemen alamat
    const addressList = document.getElementById('addressList');
    const addressModal = document.getElementById('addressModal');
    const addressForm = document.getElementById('addressForm');
    const addAddress = document.getElementById('addAddress');
    const closeAddressModal = document.getElementById('closeAddressModal');
    // Elemen ganti password
    const passwordForm = document.getElementById('passwordForm');
    const showPasswordForm = document.getElementById('showPasswordForm');
    const cancelPasswordForm = document.getElementById('cancelPasswordForm');

    const oldPassword = document.getElementById('oldPassword');
    const newPassword = document.getElementById('newPassword');
    const confirmPassword = document.getElementById('confirmPassword');

    function aman(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }


// Tampilkan form ganti password
// Tampilkan dan tutup form ganti password
if (showPasswordForm && passwordForm && cancelPasswordForm) {
    showPasswordForm.addEventListener('click', () => {
        passwordForm.classList.remove('hidden');
        showPasswordForm.disabled = true;
    });

    cancelPasswordForm.addEventListener('click', () => {
        passwordForm.reset();
        passwordForm.classList.add('hidden');
        showPasswordForm.disabled = false;
    });
}

// Proses ganti password
passwordForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (newPassword.value !== confirmPassword.value) {
        window.sportshopNotifications.toast('Konfirmasi password tidak cocok.');
        confirmPassword.focus();
        return;
    }

    const tombol = passwordForm.querySelector('button[type="submit"]');

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Memperbarui password...'
    );

    try {
        const response = await fetch(API + 'ganti-password.php', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                password_lama: oldPassword.value,
                password_baru: newPassword.value,
                konfirmasi_password: confirmPassword.value
            })
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengganti password.');
        }

        window.sportshopNotifications.toast(hasil.pesan);

        passwordForm.reset();
        passwordForm.classList.add('hidden');
        showPasswordForm.disabled = false;

    } catch (error) {
        window.sportshopNotifications.toast(error.message);

    } finally {
        await selesaiLoading();
    }
});

    async function muatProfil() {
        try {
            const response = await fetch(API + 'data.php', {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil profil.');
            }

            const data = hasil.data.profil;

            nama.value = data.nama || '';
            username.value = data.username || '';
            email.value = data.email || '';
            noTelp.value = data.no_telp || '';

        } catch (error) {
            console.error(error);
            window.sportshopNotifications.toast(error.message);
        }
    }

    profileForm.addEventListener('submit', async event => {
        event.preventDefault();

        const tombol = profileForm.querySelector('button[type="submit"]');
        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Menyimpan profil...'
        );

        try {
            const response = await fetch(API + 'update.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    nama: nama.value.trim(),
                    email: email.value.trim(),
                    no_telp: noTelp.value.trim()
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal menyimpan profil.');
            }

            window.sportshopNotifications.toast(hasil.pesan);
            await muatProfil();

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
        } finally {
            await selesaiLoading();
        }
    });

    async function muatAlamat() {
        addressList.innerHTML = '<p>Memuat alamat...</p>';

        try {
            const response = await fetch(API + 'alamat-list.php', {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil alamat.');
            }

            const items = hasil.data.items || [];

            if (items.length === 0) {
                addressList.innerHTML = '<p>Belum ada alamat pengiriman.</p>';
                return;
            }

            addressList.innerHTML = items.map(item => `
                <article class="address-card ${Number(item.is_utama) === 1 ? 'primary' : ''}">
                    <div class="address-card-top">
                        <h3>
                            ${aman(item.label_alamat)}
                            ${Number(item.is_utama) === 1
                                ? '<span class="primary-label">UTAMA</span>'
                                : ''}
                        </h3>
                    </div>
                    <p><strong>${aman(item.nama_penerima)}</strong> • ${aman(item.no_telp)}</p>
                    <p>
                        ${aman(item.alamat_lengkap)},
                        ${aman(item.kota)},
                        ${aman(item.provinsi)},
                        ${aman(item.kode_pos)}
                    </p>
                    <div class="address-actions">
                        <button type="button" data-action="edit" data-id="${item.id_alamat}">
                            Ubah
                        </button>
                        <button type="button" class="delete" data-action="delete" data-id="${item.id_alamat}">
                            Hapus
                        </button>
                        ${Number(item.is_utama) !== 1
                            ? `<button type="button" data-action="primary" data-id="${item.id_alamat}">
                                Jadikan Utama
                               </button>`
                            : ''}
                    </div>
                </article>
            `).join('');

        } catch (error) {
            console.error(error);
            addressList.innerHTML = `<p>${aman(error.message)}</p>`;
        }
    }

    function bukaModal() {
        addressForm.reset();
        document.getElementById('addressId').value = '';
        document.getElementById('addressModalTitle').textContent = 'Tambah Alamat';
        addressModal.classList.remove('hidden');
    }


async function ubahAlamat(id) {
    try {
        const response = await fetch(API + 'alamat-list.php', {
            credentials: 'same-origin'
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil alamat.');
        }

        const alamat = (hasil.data.items || []).find(
            item => Number(item.id_alamat) === Number(id)
        );

        if (!alamat) throw new Error('Alamat tidak ditemukan.');

        document.getElementById('addressId').value = alamat.id_alamat;
        document.getElementById('labelAlamat').value = alamat.label_alamat;
        document.getElementById('namaPenerima').value = alamat.nama_penerima;
        document.getElementById('teleponPenerima').value = alamat.no_telp;
        document.getElementById('alamatLengkap').value = alamat.alamat_lengkap;
        document.getElementById('kota').value = alamat.kota;
        document.getElementById('provinsi').value = alamat.provinsi;
        document.getElementById('kodePos').value = alamat.kode_pos;
        document.getElementById('alamatUtama').checked =
            Number(alamat.is_utama) === 1;

        document.getElementById('addressModalTitle').textContent = 'Ubah Alamat';
        addressModal.classList.remove('hidden');

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    }
}

    function tutupModal() {
        addressModal.classList.add('hidden');
    }

    addAddress.addEventListener('click', bukaModal);
    closeAddressModal.addEventListener('click', tutupModal);

    addressModal.addEventListener('click', event => {
        if (event.target === addressModal) tutupModal();
    });

    
addressForm.addEventListener('submit', async event => {
    event.preventDefault();

    const tombol = addressForm.querySelector('.modal-submit');
    const idAlamat = document.getElementById('addressId').value;

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        'Menyimpan alamat...'
    );

    try {
        const data = {
            label_alamat: document.getElementById('labelAlamat').value,
            nama_penerima: document.getElementById('namaPenerima').value.trim(),
            no_telp: document.getElementById('teleponPenerima').value.trim(),
            alamat_lengkap: document.getElementById('alamatLengkap').value.trim(),
            kota: document.getElementById('kota').value.trim(),
            provinsi: document.getElementById('provinsi').value.trim(),
            kode_pos: document.getElementById('kodePos').value.trim(),
            is_utama: document.getElementById('alamatUtama').checked
        };

        const endpoint = idAlamat ? 'alamat-ubah.php' : 'alamat-tambah.php';

        if (idAlamat) {
            data.id_alamat = Number(idAlamat);
        }

        const response = await fetch(API + endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal menyimpan alamat.');
        }

        window.sportshopNotifications.toast(hasil.pesan);
        tutupModal();
        await muatAlamat();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
    }
});


    // Sementara tombol ubah/hapus/jadikan utama akan diaktifkan
    // setelah API masing-masing dibuat.
    
addressList.addEventListener('click', async event => {
    const tombol = event.target.closest('button[data-action]');
    if (!tombol) return;

    const id = Number(tombol.dataset.id);
    const aksi = tombol.dataset.action;

    if (aksi === 'edit') {
        await ubahAlamat(id);
        return;
    }

    let endpoint = '';
    let pesanKonfirmasi = '';

    if (aksi === 'delete') {
        endpoint = 'alamat-hapus.php';
        pesanKonfirmasi = 'Yakin ingin menghapus alamat ini?';
    } else if (aksi === 'primary') {
        endpoint = 'alamat-utama.php';
        pesanKonfirmasi = 'Jadikan alamat ini sebagai alamat utama?';
    }

    if (!endpoint || !await window.sportshopNotifications.confirm(
        pesanKonfirmasi,
        {
            danger: aksi === 'delete',
            confirmText: aksi === 'delete' ? 'Hapus alamat' : 'Jadikan utama'
        }
    )) return;

    const selesaiLoading = window.sportshopLoading.button(
        tombol,
        aksi === 'delete' ? 'Menghapus alamat...' : 'Memperbarui alamat...'
    );

    try {
        const response = await fetch(API + endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id_alamat: id
            })
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Operasi alamat gagal.');
        }

        window.sportshopNotifications.toast(hasil.pesan);
        await muatAlamat();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
    }
});


    // Tombol modal menggunakan submit form.
    addressForm.querySelector('.modal-submit').type = 'submit';

    muatProfil();
    muatAlamat();
});
