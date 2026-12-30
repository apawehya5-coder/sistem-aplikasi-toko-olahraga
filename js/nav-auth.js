(async function () {
    const body = document.body;

    // Default pengunjung.
    body.dataset.authenticated = 'false';

    try {
        const root = new URL('../', document.currentScript.src);

        const response = await fetch(
            new URL('api/auth/me.php', root),
            {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-store'
            }
        );

        const hasil = await response.json();

        if (
    response.ok &&
    hasil.sukses &&
    hasil.data &&
    hasil.data.role === 'pelanggan'
) {
    body.dataset.authenticated = 'true';
    body.dataset.userName = hasil.data.nama || '';
    body.dataset.userRole = hasil.data.role || '';
}
    } catch (error) {
        console.error('Pemeriksaan sesi gagal:', error);
    }
})();
