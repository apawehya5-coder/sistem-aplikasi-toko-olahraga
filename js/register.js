// Menghubungkan form di pages/umum/register.html ke api/auth/register.php
(function () {
    const root = new URL('../', document.currentScript.src);
    const form = document.getElementById('registerForm');
    const pesan = document.getElementById('registerMessage');
    const tombol = form.querySelector('.register-button');

    function tampilkan(teks, jenis) {
        pesan.textContent = teks;
        pesan.className = 'register-message ' + jenis;
        pesan.hidden = !teks;
        if (teks) pesan.scrollIntoView({ block: 'nearest' });
    }

    form.addEventListener('submit', async function (e) {
        e.preventDefault(); // validasi "required" dari HTML sudah jalan sebelum ini
        tampilkan('', '');
        const selesaiLoading = window.sportshopLoading.button(
            tombol,
            'Membuat akun...'
        );

        try {
            const respons = await fetch(new URL('api/auth/register.php', root), {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(Object.fromEntries(new FormData(form)))
            });
            const hasil = await respons.json();
            if (hasil.sukses) {
                tampilkan(hasil.pesan, 'success');

                await selesaiLoading();
                window.sportshopFeedback.success(tombol);

                console.log('Root:', root.href);
                console.log(
                'Tujuan redirect:',
                new URL('pages/umum/login.html?terdaftar=1', root).href
            );
                setTimeout(function () {
                    location.href = new URL('pages/umum/login.html?terdaftar=1', root);
                }, 1200);
                return; // tombol tetap nonaktif sampai pindah halaman
            }
            tampilkan(hasil.pesan, 'error');
        } catch (err) {
            tampilkan('Tidak bisa menghubungi server. Pastikan Apache aktif.', 'error');
        }
        await selesaiLoading();
    });
})();
