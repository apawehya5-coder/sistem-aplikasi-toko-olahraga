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
            const response = await fetch('../../api/auth/logout.php', {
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

            window.location.href = '../../index.html';

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
            logoutBtn.disabled = false;
        }
    });
});