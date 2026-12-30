const API = '../../api';

const userTableBody = document.getElementById('userTableBody');
const userModal = document.getElementById('userModal');
const userForm = document.getElementById('userForm');

const addUserBtn = document.getElementById('addUserBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const searchUser = document.getElementById('searchUser');

const userIdInput = document.getElementById('userId');
const namaInput = document.getElementById('nama');
const usernameInput = document.getElementById('username');
const emailInput = document.getElementById('email');
const noHpInput = document.getElementById('noHp');
const passwordInput = document.getElementById('password');
const passwordHint = document.getElementById('passwordHint');
const roleInput = document.getElementById('role');
const modalTitle = document.getElementById('modalTitle');

let daftarUser = [];

async function ambilJSON(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options
    });

    const hasil = await response.json();

    if (!response.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || 'Terjadi kesalahan.');
    }

    return hasil;
}

// ======================================
// MEMUAT DAFTAR USER
// ======================================

async function muatUser() {
    if (!userTableBody.children.length) {
        userTableBody.innerHTML =
            '<tr><td colspan="7">Memuat pengguna...</td></tr>';
    }
    try {
        const hasil = await ambilJSON(`${API}/users/list.php`);

        daftarUser = hasil.data || [];
        tampilkanUser();

    } catch (error) {
        console.error(error);

        userTableBody.innerHTML = `
            <tr>
                <td colspan="7">${error.message}</td>
            </tr>
        `;
    }
}

// ======================================
// MENAMPILKAN DAFTAR USER
// ======================================

function tampilkanUser() {
    const kataKunci = searchUser.value.toLowerCase().trim();

    const hasilFilter = daftarUser.filter(user => {
        return (
            String(user.nama).toLowerCase().includes(kataKunci) ||
            String(user.username).toLowerCase().includes(kataKunci)
        );
    });

    userTableBody.innerHTML = '';

    if (hasilFilter.length === 0) {
        userTableBody.innerHTML = `
            <tr>
                <td colspan="7">User tidak ditemukan.</td>
            </tr>
        `;
        return;
    }

    hasilFilter.forEach(user => {
        const baris = document.createElement('tr');

        const data = [
            user.id_user,
            user.nama,
            user.username,
            user.email || '-',
            user.role_label,
            user.status_label
        ];

        data.forEach((nilai, index) => {
            const kolom = document.createElement('td');
            kolom.textContent = nilai;

            if (index === 5) {
                kolom.className = user.status === 'on'
                    ? 'status-active'
                    : 'status-inactive';
            }

            baris.appendChild(kolom);
        });

        const aksi = document.createElement('td');
        aksi.className = 'action-cell';

        const tombolUbah = document.createElement('button');
        tombolUbah.type = 'button';
        tombolUbah.className = 'action-btn';
        tombolUbah.textContent = 'Ubah';
        tombolUbah.dataset.aksi = 'ubah';
        tombolUbah.dataset.id = user.id_user;

        aksi.appendChild(tombolUbah);

        if (!user.is_me) {
            const tombolStatus = document.createElement('button');
            tombolStatus.type = 'button';
            tombolStatus.className = 'action-btn';
            tombolStatus.textContent = user.status === 'on'
                ? 'Nonaktifkan'
                : 'Aktifkan';

            tombolStatus.dataset.aksi = 'status';
            tombolStatus.dataset.id = user.id_user;
            tombolStatus.dataset.status = user.status === 'on' ? 'off' : 'on';

            aksi.appendChild(document.createTextNode(' • '));
            aksi.appendChild(tombolStatus);
        }

        baris.appendChild(aksi);
        userTableBody.appendChild(baris);
    });
}

// ======================================
// MODAL TAMBAH USER
// ======================================

function bukaModalTambah() {
    userForm.reset();

    userIdInput.value = '';
    modalTitle.textContent = 'Tambah User';

    passwordInput.required = true;
    passwordHint.textContent = 'Password wajib diisi untuk user baru.';
    roleInput.disabled = false;

    userModal.classList.add('show');
}

addUserBtn.addEventListener('click', bukaModalTambah);

// ======================================
// MODAL UBAH USER
// ======================================

function bukaModalUbah(user) {
    userForm.reset();

    userIdInput.value = user.id_user;
    namaInput.value = user.nama;
    usernameInput.value = user.username;
    emailInput.value = user.email || '';
    noHpInput.value = user.no_telp || '';
    roleInput.value = user.role;

    passwordInput.value = '';
    passwordInput.required = false;

    passwordHint.textContent =
        'Kosongkan jika tidak ingin mengganti password.';

    modalTitle.textContent = 'Ubah User';

    // Role akun yang sedang login tidak boleh diganti.
    roleInput.disabled = Boolean(user.is_me);

    userModal.classList.add('show');
}

// ======================================
// MENUTUP MODAL
// ======================================

function tutupModal() {
    userModal.classList.remove('show');
    userForm.reset();
    roleInput.disabled = false;
}

closeModal.addEventListener('click', tutupModal);
cancelBtn.addEventListener('click', tutupModal);

// ======================================
// AKSI TOMBOL UBAH / STATUS
// ======================================

userTableBody.addEventListener('click', async event => {
    const tombol = event.target.closest('button[data-aksi]');

    if (!tombol) return;

    const id = Number(tombol.dataset.id);
    const user = daftarUser.find(item => Number(item.id_user) === id);

    if (!user) return;

    if (tombol.dataset.aksi === 'ubah') {
        bukaModalUbah(user);
        return;
    }

    if (tombol.dataset.aksi === 'status') {
        const statusBaru = tombol.dataset.status;

        const konfirmasi = statusBaru === 'off'
            ? `Nonaktifkan akun ${user.nama}?`
            : `Aktifkan kembali akun ${user.nama}?`;

        if (!await window.sportshopNotifications.confirm(
            konfirmasi,
            {
                danger: statusBaru === 'off',
                confirmText: statusBaru === 'off'
                    ? 'Nonaktifkan akun'
                    : 'Aktifkan akun'
            }
        )) return;

        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Memperbarui akun...'
        );

        try {
            const hasil = await ambilJSON(`${API}/users/ubah-status.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_user: id,
                    status: statusBaru
                })
            });

            window.sportshopNotifications.toast(hasil.pesan);
            await muatUser();

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
        } finally {
            await selesaiLoading();
        }
    }
});

// ======================================
// SIMPAN TAMBAH / UBAH USER
// ======================================

userForm.addEventListener('submit', async event => {
    event.preventDefault();

    const tombolSimpan = userForm.querySelector('.save-btn');
    const sedangEdit = userIdInput.value !== '';

    const dataUser = {
        id_user: Number(userIdInput.value),
        nama: namaInput.value.trim(),
        username: usernameInput.value.trim(),
        email: emailInput.value.trim(),
        no_telp: noHpInput.value.trim(),
        password: passwordInput.value,
        role: roleInput.value
    };

    if (
        !dataUser.nama ||
        !dataUser.username ||
        !dataUser.email ||
        !dataUser.role ||
        (!sedangEdit && !dataUser.password)
    ) {
        window.sportshopNotifications.toast('Mohon lengkapi semua data wajib.');
        return;
    }

    const endpoint = sedangEdit
        ? `${API}/users/ubah.php`
        : `${API}/users/tambah.php`;

    const selesaiLoading = window.sportshopLoading.button(
        tombolSimpan,
        'Menyimpan pengguna...'
    );

    // Role dinonaktifkan untuk akun sendiri, tetapi nilainya tetap dikirim.
    roleInput.disabled = false;

    try {
        const hasil = await ambilJSON(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dataUser)
        });

        window.sportshopNotifications.toast(hasil.pesan);

        tutupModal();
        await muatUser();

    } catch (error) {
        window.sportshopNotifications.toast(error.message);
    } finally {
        await selesaiLoading();
    }
});

// ======================================
// PENCARIAN USER
// ======================================

searchUser.addEventListener('input', tampilkanUser);

// ======================================
// JALANKAN SAAT HALAMAN DIBUKA
// ======================================

muatUser();
