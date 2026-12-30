(async function () {
    const elemenNama = document.getElementById('namaPengguna');

    if (!elemenNama) return;

    try {
        const response = await fetch('../../api/auth/me.php', {
            credentials: 'same-origin',
            cache: 'no-store'
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Gagal mengambil data pengguna.');
        }

        const pengguna = hasil.data;

        elemenNama.textContent =
            pengguna.nama || pengguna.username || 'Pengguna';

    } catch (error) {
        console.error('Gagal memuat nama pengguna:', error);
        elemenNama.textContent = 'Pengguna';
    }
})();
