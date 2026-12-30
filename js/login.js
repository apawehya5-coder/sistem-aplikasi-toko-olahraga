// Menghubungkan form di index.html ke api/auth/login.php
(function () {
    const root = new URL('../', document.currentScript.src); // folder utama proyek
    const form = document.getElementById('loginForm');
    const pesan = document.getElementById('loginMessage');
    const tombol = form.querySelector('.login-button');

    function tampilkan(teks) {
        pesan.textContent = teks;
        pesan.hidden = !teks;
    }

    if (new URLSearchParams(location.search).has('terdaftar')) {
        tampilkan('Registrasi berhasil. Silakan login.');
        pesan.style.color = '#39865d';
    }

    document.getElementById('forgotPassword').addEventListener('click', function (e) {
        e.preventDefault();
        pesan.style.color = '';
        tampilkan('Fitur lupa password belum tersedia. Hubungi admin toko.');
    });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        pesan.style.color = '';
        tampilkan('');

        const identitas = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        if (!identitas || !password) {
            tampilkan('Username/email dan password wajib diisi.');
            return;
        }

        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Memeriksa akun...'
        );
        try {
            const respons = await fetch(new URL('api/auth/login.php', root), {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identitas, password })
            });
            const hasil = await respons.json();
            if (hasil.sukses) {
                await selesaiLoading();
                window.sportshopFeedback.success(tombol);
                location.href = new URL(hasil.data.redirect, root);
                return;
            }
            tampilkan(hasil.pesan);
        } catch (err) {
            tampilkan('Tidak bisa menghubungi server. Buka lewat http://localhost/ dan pastikan Apache aktif.');
        }
        await selesaiLoading();
    });
})();
