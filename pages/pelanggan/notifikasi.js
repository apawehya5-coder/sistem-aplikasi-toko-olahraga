document.addEventListener('DOMContentLoaded', () => {
    const notificationButton = document.getElementById('notificationButton');
    const notificationDropdown = document.getElementById('notificationDropdown');

    if (!notificationButton || !notificationDropdown) return;

    const notificationList = notificationDropdown.querySelector('.notification-list');
    const notificationCount = notificationDropdown.querySelector('.notification-header span');
    const notificationDot = notificationButton.querySelector('.notification-dot');

    const API_URL = '../../api/notifikasi/';
    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );
    let knownNotificationIds = null;
    let previousUnreadCount = null;
    let notificationLoadPromise = null;
    let bellShakeTimer = null;
    let badgePulseTimer = null;

    if (notificationDot) {
        notificationDot.hidden = true;
    }

    function escapeHTML(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function formatTanggal(tanggal) {
        return new Date(tanggal.replace(' ', 'T')).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
    }

    function setNotificationDropdownOpen(isOpen) {
        notificationButton.setAttribute('aria-expanded', String(isOpen));
        if (isOpen || !document.body.classList.contains('anim-ready')) {
            notificationDropdown.hidden = !isOpen;
        }
    }

    function linkNotifikasi(item) {
        if (item.tipe === 'promo') {
            return 'katalog.html?promo=true';
        }

        if (
            ['pesanan', 'pembayaran', 'pengiriman'].includes(item.tipe)
        ) {
            return 'riwayat-pesanan.html';
        }

        return 'beranda.html';
    }

    function jalankanAnimasi(elemen, namaKelas) {
        if (!elemen || reducedMotion.matches) return;
        elemen.classList.remove(namaKelas);
        void elemen.offsetWidth;
        elemen.classList.add(namaKelas);
    }

    function tampilkanJumlah(jumlah, jumlahBerubah) {
        const jumlahAman = Number.isFinite(jumlah)
            ? Math.max(0, Math.floor(jumlah))
            : 0;

        if (notificationCount) {
            notificationCount.textContent = `${jumlahAman} belum dibaca`;
        }

        notificationButton.setAttribute(
            'aria-label',
            jumlahAman > 0
                ? `Notifikasi, ${jumlahAman} belum dibaca`
                : 'Notifikasi'
        );

        if (notificationDot) {
            notificationDot.textContent = jumlahAman > 99
                ? '99+'
                : String(jumlahAman);
            notificationDot.hidden = jumlahAman === 0;
            notificationDot.classList.remove('anim-notification-pulse');

            if (jumlahAman === 0) {
                notificationDot.classList.remove(
                    'anim-notification-badge-pop'
                );
            } else if (jumlahBerubah) {
                jalankanAnimasi(
                    notificationDot,
                    'anim-notification-badge-pop'
                );
            }
        }
    }

    function animasikanNotifikasiBaru(items) {
        if (!items.length) return;

        notificationButton.classList.remove(
            'anim-notification-bell-shake'
        );
        void notificationButton.offsetWidth;
        notificationButton.classList.add(
            'anim-notification-bell-shake'
        );
        window.clearTimeout(bellShakeTimer);
        bellShakeTimer = window.setTimeout(() => {
            notificationButton.classList.remove(
                'anim-notification-bell-shake'
            );
        }, reducedMotion.matches ? 0 : 650);

        if (notificationDot && !notificationDot.hidden && !reducedMotion.matches) {
            jalankanAnimasi(
                notificationDot,
                'anim-notification-pulse'
            );
            window.clearTimeout(badgePulseTimer);
            badgePulseTimer = window.setTimeout(() => {
                notificationDot.classList.remove(
                    'anim-notification-pulse'
                );
            }, 1900);
        }

        if (reducedMotion.matches || !notificationList) return;
        const bellRect = notificationButton.getBoundingClientRect();

        items.slice(0, 3).forEach((item, index) => {
            window.setTimeout(() => {
                if (notificationDropdown.hidden) return;
                const id = String(Number(item.id_notifikasi));
                const source = Array.from(
                    notificationList.querySelectorAll('.notification-item[data-id]')
                ).find(element => element.dataset.id === id);
                if (!source) return;

                const sourceRect = source.getBoundingClientRect();
                if (!sourceRect.width || !sourceRect.height) return;

                const flyer = source.cloneNode(true);
                flyer.classList.add('anim-notification-fly');
                flyer.setAttribute('aria-hidden', 'true');
                flyer.removeAttribute('href');
                flyer.style.left = `${sourceRect.left}px`;
                flyer.style.top = `${sourceRect.top}px`;
                flyer.style.width = `${sourceRect.width}px`;
                flyer.style.height = `${sourceRect.height}px`;
                flyer.style.setProperty(
                    '--anim-notification-fly-x',
                    `${bellRect.left + bellRect.width / 2 -
                        (sourceRect.left + sourceRect.width / 2)}px`
                );
                flyer.style.setProperty(
                    '--anim-notification-fly-y',
                    `${bellRect.top + bellRect.height / 2 -
                        (sourceRect.top + sourceRect.height / 2)}px`
                );
                document.body.appendChild(flyer);

                window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => {
                        flyer.classList.add(
                            'anim-notification-fly-active'
                        );
                    });
                });
                window.setTimeout(() => flyer.remove(), 700);
            }, index * 90);
        });
    }

    function tampilkanNotifikasi(items) {
        if (!notificationList) return;

        if (items.length === 0) {
            notificationList.innerHTML =
                '<p class="notification-empty">Belum ada notifikasi.</p>';
            return;
        }

        notificationList.innerHTML = items.map(item => `
            <a href="${linkNotifikasi(item)}"
               class="notification-item ${Number(item.sudah_dibaca) === 0 ? 'unread' : ''}"
               data-id="${Number(item.id_notifikasi)}">

                <span class="notification-item-icon">🔔</span>

                <span class="notification-item-copy">
                    <strong>${escapeHTML(item.judul)}</strong>
                    <small>${escapeHTML(item.pesan)}</small>
                    <small>${escapeHTML(formatTanggal(item.created_at))}</small>
                </span>

                ${Number(item.sudah_dibaca) === 0
                    ? '<span class="notification-unread"></span>'
                    : ''}
            </a>
        `).join('');

        notificationList.querySelectorAll('.notification-item[data-id]')
            .forEach(itemElement => {
                itemElement.addEventListener('click', async event => {
                    event.preventDefault();

                    const id = Number(itemElement.dataset.id);
                    const tujuan = itemElement.getAttribute('href');

                    try {
                        await fetch(API_URL + 'baca.php', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                id_notifikasi: id
                            })
                        });

                        await muatNotifikasi();
                    } catch (error) {
                        console.error('Gagal menandai notifikasi:', error);
                    }

                    window.location.href = tujuan;
                });
            });
    }

    async function muatNotifikasi(options) {
        const pengaturan = options || {};
        if (notificationLoadPromise) {
            await notificationLoadPromise;
            if (pengaturan.deteksiBaru) {
                return muatNotifikasi(pengaturan);
            }
            return;
        }

        const permintaan = (async () => {
            try {
                const response = await fetch(API_URL + 'daftar.php');
                const hasil = await response.json();

                if (!response.ok || !hasil.sukses) {
                    throw new Error(hasil.pesan || 'Gagal mengambil notifikasi.');
                }

                if (!hasil.data || !Array.isArray(hasil.data.items)) {
                    throw new Error('Format daftar notifikasi tidak valid.');
                }

                const items = hasil.data.items;
                const jumlahBelumDibaca = Math.max(
                    0,
                    Number(hasil.data.jumlah_belum_dibaca) || 0
                );
                const idSaatIni = new Set(
                    items
                        .map(item => Number(item.id_notifikasi))
                        .filter(id => Number.isSafeInteger(id) && id > 0)
                );
                const notifikasiBaru = pengaturan.deteksiBaru &&
                    knownNotificationIds !== null
                    ? items.filter(item => {
                        const id = Number(item.id_notifikasi);
                        return Number.isSafeInteger(id) &&
                            id > 0 &&
                            !knownNotificationIds.has(id);
                    })
                    : [];
                const jumlahBerubah = previousUnreadCount !== null &&
                    previousUnreadCount !== jumlahBelumDibaca;

                tampilkanJumlah(jumlahBelumDibaca, jumlahBerubah);
                tampilkanNotifikasi(items);
                if (notifikasiBaru.length) {
                    animasikanNotifikasiBaru(notifikasiBaru);
                }

                knownNotificationIds = idSaatIni;
                previousUnreadCount = jumlahBelumDibaca;

            } catch (error) {
                console.error('Gagal memuat notifikasi:', error);

                if (notificationList) {
                    notificationList.innerHTML =
                        '<p class="notification-empty">Notifikasi gagal dimuat.</p>';
                }
            }
        })();
        notificationLoadPromise = permintaan;

        try {
            await permintaan;
        } finally {
            if (notificationLoadPromise === permintaan) {
                notificationLoadPromise = null;
            }
        }
    }

    function muatNotifikasiUntukPelanggan() {
        if (
            !document.body.hasAttribute('data-authenticated') ||
            document.body.dataset.authenticated === 'true'
        ) {
            muatNotifikasi();
            return;
        }

        const authObserver = new MutationObserver(() => {
            if (document.body.dataset.authenticated !== 'true') return;
            authObserver.disconnect();
            muatNotifikasi();
        });
        authObserver.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-authenticated']
        });
    }

    notificationButton.addEventListener('click', event => {
        event.stopPropagation();
        const isOpen =
            notificationButton.getAttribute('aria-expanded') === 'true';
        setNotificationDropdownOpen(!isOpen);
        if (!isOpen) {
            muatNotifikasi({ deteksiBaru: true });
        }
    });

    document.addEventListener('click', event => {
        if (
            !notificationButton.contains(event.target) &&
            !notificationDropdown.contains(event.target)
        ) {
            setNotificationDropdownOpen(false);
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !notificationDropdown.hidden) {
            setNotificationDropdownOpen(false);
            notificationButton.focus();
        }
    });

    muatNotifikasiUntukPelanggan();
});
