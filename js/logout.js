document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');

    if (!logoutBtn) return;

    logoutBtn.addEventListener('click', async () => {
        if (!await window.sportshopNotifications.confirm(
            'Yakin ingin keluar dari akun?',
            { confirmText: 'Keluar' }
        )) return;

        logoutBtn.disabled = true;

        try {
            const apiUrl = new URL(
                '../../api/auth/logout.php',
                window.location.href
            );

            const response = await fetch(apiUrl, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({})
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal logout.');
            }

            const loginUrl = new URL(
                '../../index.html',
                window.location.href
            );

            window.location.replace(loginUrl.href);

        } catch (error) {
            window.sportshopNotifications.toast(error.message || 'Terjadi kesalahan saat logout.');
            logoutBtn.disabled = false;
        }
    });
});
