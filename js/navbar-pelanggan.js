document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.nav-links');
    if (!nav) return;

    const links = [...nav.querySelectorAll('a')];
    links.forEach(link => {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
    });

    const halaman = window.location.pathname.split('/').pop().toLowerCase();
    const params = new URLSearchParams(window.location.search);
    let menuAktif = '';

    if (halaman === 'beranda.html') {
        menuAktif = 'home';
    } else if (halaman === 'detail-produk.html') {
        menuAktif = 'shop';
    } else if (halaman === 'katalog.html') {
        const gender = (params.get('gender') || '').trim().toLowerCase();
        const kategori = (params.get('category') || '').trim().toLowerCase();
        const olahraga = (
            params.get('olahraga') || params.get('sport') || ''
        ).trim().toLowerCase();
        const promo = (params.get('promo') || '').trim().toLowerCase();
        const promoId = (params.get('promo_id') || '').trim();

        if (gender === 'men') {
            menuAktif = 'men';
        } else if (gender === 'women') {
            menuAktif = 'women';
        } else if (
            (kategori && kategori !== 'all') ||
            (olahraga && olahraga !== 'all')
        ) {
            menuAktif = 'sports';
        } else if (promo === 'true' || promoId) {
            menuAktif = 'sale / promo';
        } else {
            menuAktif = 'shop';
        }
    }

    const linkAktif = links.find(
        link => link.textContent.trim().toLowerCase() === menuAktif
    );

    if (linkAktif) {
        linkAktif.classList.add('active');
        linkAktif.setAttribute('aria-current', 'page');
    }
});
