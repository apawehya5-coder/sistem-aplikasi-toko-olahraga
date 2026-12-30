/**
 * Auth Guard: pemeriksaan sesi, role, dan logout.
 */
(function () {
    const script = document.currentScript;
    const root = new URL('../', script.src);

    const roleBoleh = (script.dataset.role || '')
        .split(',')
        .map(role => role.trim())
        .filter(Boolean);

    let sedangMemeriksa = false;
    let sedangLogout = false;

    // Memeriksa sesi dan role pengguna.
    async function periksa() {
        if (sedangMemeriksa || sedangLogout) return;

        sedangMemeriksa = true;
        document.documentElement.style.visibility = 'hidden';

        try {
            const respons = await fetch(
                new URL('api/auth/me.php', root),
                {
                    credentials: 'same-origin',
                    cache: 'no-store'
                }
            );

            if (respons.status === 401) {
                location.replace(
                    new URL('pages/umum/login.html', root)
                );
                return;
            }

            const hasil = await respons.json();

            if (!respons.ok || !hasil.sukses) {
                throw new Error('Sesi tidak valid.');
            }

            if (
                roleBoleh.length &&
                !roleBoleh.includes(hasil.data.role)
            ) {
                location.replace(
                    new URL(hasil.data.redirect, root)
                );
                return;
            }

            document.documentElement.style.visibility = '';

        } catch (error) {
            console.error('Pemeriksaan sesi gagal:', error);

            location.replace(
                new URL('pages/umum/login.html', root)
            );

        } finally {
            sedangMemeriksa = false;
        }
    }

    // SATU listener untuk seluruh tombol logout.
    document.addEventListener('click', async function (e) {
        const tombol = e.target.closest(
            '.logout-btn, .finance-logout, .signout-link, #logoutBtn'
        );

        if (!tombol) return;

        e.preventDefault();

        if (sedangLogout) return;

        if (!await window.sportshopNotifications.confirm(
            'Yakin ingin keluar dari akun?',
            { confirmText: 'Keluar' }
        )) {
            return;
        }

        sedangLogout = true;
        tombol.style.pointerEvents = 'none';

        try {
            const respons = await fetch(
                new URL('api/auth/logout.php', root),
                {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: '{}'
                }
            );

            const hasil = await respons.json();

            if (!respons.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Logout gagal.');
            }

            location.replace(
                new URL('pages/umum/login.html', root)
            );

        } catch (error) {
            sedangLogout = false;
            tombol.style.pointerEvents = '';

            window.sportshopNotifications.toast(error.message || 'Logout gagal.');
        }
    });

    // Periksa ulang saat halaman dibuka atau kembali lewat Back.
    window.addEventListener('pageshow', function () {
        periksa();
    });

    window.addEventListener('pagehide', function () {
        document.documentElement.style.visibility = 'hidden';
    });

    periksa();
})();
