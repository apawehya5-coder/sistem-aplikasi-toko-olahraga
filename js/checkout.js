function iniciarCheckout() {
    const API_KERANJANG = '../../api/keranjang/';
    const API_PROFIL = '../../api/profil/';
    const API_PESANAN = '../../api/pesanan/';
    const API_KONFIGURASI_PEMBAYARAN =
        '../../api/pembayaran/konfigurasi-publik.php';

    const daftarAlamat = document.getElementById('daftarAlamatCheckout');
    const orderItems = document.getElementById('orderItems');
    const subtotalElement = document.getElementById('subtotal');
    const totalElement = document.getElementById('total');
    const panelTujuan = document.getElementById('informasiTujuanPembayaran');
    const checkoutForm = document.getElementById('checkoutForm');
    const tombolPesan = document.querySelector('.place-order-button');

    const parameter = new URLSearchParams(window.location.search);

    // Ambil ID keranjang dari halaman keranjang.
    const idsPilihan = (parameter.get('items') || '')
        .split(',')
        .map(id => Number(id))
        .filter(id => Number.isInteger(id) && id > 0);

    const idsUnik = [...new Set(idsPilihan)];

    let alamatTersedia = [];
    let keranjangTersedia = [];
    let konfigurasiMetode = {};
    const metodeTersedia = {
        transfer: false,
        ewallet: false,
        qris: false
    };

    function rupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    }

    function aman(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function gambarProduk(gambar) {
        if (!gambar) return '';

        if (/^https?:\/\//i.test(gambar)) return gambar;

        const namaFile = gambar.replace(/^\/+/, '');

        return namaFile.startsWith('uploads/')
            ? `../../${namaFile}`
            : `../../uploads/products/${namaFile}`;
    }

    function tambahBaris(panel, label, nilai) {
        const baris = document.createElement('div');
        baris.className = 'payment-destination-row';

        const nama = document.createElement('strong');
        nama.textContent = label;
        const nilaiBaris = document.createElement('span');
        nilaiBaris.textContent = nilai || '-';
        baris.append(nama, nilaiBaris);
        panel.appendChild(baris);
    }

    function tambahPeringatanContoh(panel) {
        const peringatan = document.createElement('p');
        peringatan.className = 'payment-example-notice';
        peringatan.textContent =
            'Informasi tujuan ini hanya contoh dan bukan untuk transaksi sungguhan.';
        panel.appendChild(peringatan);
    }

    function tampilkanTujuanEwallet() {
        const penyedia = document.getElementById('penyediaEwallet');
        const detailTujuan = document.getElementById('detailTujuanEwallet');

        if (!penyedia || !detailTujuan) return;

        const tujuan = (konfigurasiMetode.ewallet?.tujuan || []).find(
            item => item.penyedia === penyedia.value
        );
        detailTujuan.replaceChildren();

        if (!tujuan) {
            detailTujuan.textContent =
                'Informasi tujuan E-Wallet belum tersedia.';
            return;
        }

        tambahBaris(detailTujuan, 'Penyedia', tujuan.penyedia);
        tambahBaris(detailTujuan, 'Nama pemilik akun', tujuan.nama_pemilik);
        tambahBaris(detailTujuan, 'Nomor tujuan', tujuan.nomor_tujuan);
        tambahBaris(detailTujuan, 'Total pembayaran', totalElement.textContent);

        if (tujuan.dummy) tambahPeringatanContoh(detailTujuan);
    }

    function tampilkanRekeningTransfer() {
        const pilihanBank = document.getElementById('bankTransferTujuan');
        const detailTujuan = document.getElementById('detailRekeningTransfer');

        if (!detailTujuan) return;

        const rekening = konfigurasiMetode.transfer?.rekening || [];
        const provider = pilihanBank?.value || rekening[0]?.provider;
        const tujuan = rekening.find(item => item.provider === provider);
        detailTujuan.replaceChildren();

        if (!tujuan) {
            tambahBaris(detailTujuan, 'Informasi', 'Rekening tujuan belum tersedia.');
            return;
        }

        tambahBaris(detailTujuan, 'Nama bank', `Bank ${tujuan.bank}`);
        tambahBaris(detailTujuan, 'Nomor rekening', tujuan.nomor_rekening);
        tambahBaris(detailTujuan, 'Nama pemilik', tujuan.nama_pemilik);
        tambahBaris(detailTujuan, 'Total pembayaran', totalElement.textContent);
        if (tujuan.dummy) tambahPeringatanContoh(detailTujuan);
    }

    function tampilkanTujuanPembayaran() {
        const metode = checkoutForm.querySelector(
            'input[name="metodePembayaran"]:checked'
        )?.value;

        panelTujuan.replaceChildren();
        panelTujuan.hidden = !metode;
        if (!metode) return;

        const judul = document.createElement('strong');
        judul.className = 'payment-destination-title';
        panelTujuan.appendChild(judul);

        if (metode === 'Bank Transfer') {
            const rekening = konfigurasiMetode.transfer?.rekening || [];
            judul.textContent = rekening.length === 1
                ? `Rekening tujuan Bank ${rekening[0].bank}`
                : 'Pilih rekening tujuan';

            if (!rekening.length) {
                tambahBaris(panelTujuan, 'Informasi', 'Rekening tujuan belum tersedia.');
                return;
            }

            if (rekening.length > 1) {
                const labelBank = document.createElement('label');
                labelBank.className = 'payment-provider-label';
                labelBank.htmlFor = 'bankTransferTujuan';
                labelBank.textContent = 'Pilih rekening tujuan';

                const pilihanBank = document.createElement('select');
                pilihanBank.id = 'bankTransferTujuan';
                pilihanBank.name = 'bankTransferTujuan';
                rekening.forEach(item => {
                    const option = document.createElement('option');
                    option.value = item.provider;
                    option.textContent = `Bank ${item.bank}`;
                    pilihanBank.appendChild(option);
                });
                pilihanBank.addEventListener('change', tampilkanRekeningTransfer);
                panelTujuan.appendChild(labelBank);
                panelTujuan.appendChild(pilihanBank);
            }

            const detailTujuan = document.createElement('div');
            detailTujuan.id = 'detailRekeningTransfer';
            detailTujuan.className = 'payment-destination-details';
            panelTujuan.appendChild(detailTujuan);
            tampilkanRekeningTransfer();
            return;
        }

        if (metode === 'E-Wallet') {
            const tujuan = konfigurasiMetode.ewallet?.tujuan || [];
            judul.textContent = 'Pilih tujuan E-Wallet';

            if (!tujuan.length) {
                tambahBaris(panelTujuan, 'Informasi', 'Tujuan E-Wallet belum tersedia.');
                return;
            }

            const labelPenyedia = document.createElement('label');
            labelPenyedia.className = 'payment-provider-label';
            labelPenyedia.htmlFor = 'penyediaEwallet';
            labelPenyedia.textContent = 'Penyedia E-Wallet';

            const pilihanPenyedia = document.createElement('select');
            pilihanPenyedia.id = 'penyediaEwallet';
            pilihanPenyedia.name = 'penyediaEwallet';
            tujuan.forEach(item => {
                const option = document.createElement('option');
                option.value = item.penyedia;
                option.textContent = item.penyedia;
                pilihanPenyedia.appendChild(option);
            });

            const detailTujuan = document.createElement('div');
            detailTujuan.id = 'detailTujuanEwallet';
            detailTujuan.className = 'payment-destination-details';
            pilihanPenyedia.addEventListener('change', tampilkanTujuanEwallet);
            panelTujuan.append(labelPenyedia, pilihanPenyedia, detailTujuan);
            tampilkanTujuanEwallet();
            return;
        }

        if (metode === 'QRIS') {
            const tujuan = konfigurasiMetode.qris || {};
            judul.textContent = 'QRIS OLAHRAGA';

            const gambar = document.createElement('img');
            gambar.className = 'payment-qris-placeholder';
            gambar.src = tujuan.gambar_url || '';
            gambar.alt = tujuan.aktif
                ? `QRIS resmi ${tujuan.nama_toko || 'OLAHRAGA'}`
                : 'Placeholder QRIS, bukan kode pembayaran';
            panelTujuan.appendChild(gambar);
            tambahBaris(panelTujuan, 'Nama toko', tujuan.nama_toko || 'OLAHRAGA');
            tambahBaris(panelTujuan, 'Total pembayaran', totalElement.textContent);

            const petunjuk = document.createElement('p');
            petunjuk.className = 'payment-destination-instructions';
            petunjuk.textContent = tujuan.aktif
                ? 'Pindai QRIS toko menggunakan aplikasi yang mendukung QRIS, lalu simpan bukti pembayaran.'
                : 'QRIS resmi belum tersedia; gambar ini hanya placeholder dan tidak dapat digunakan untuk pembayaran.';
            panelTujuan.appendChild(petunjuk);
            if (tujuan.dummy) tambahPeringatanContoh(panelTujuan);
        }
    }

    async function ambilJSON(url, opsi = {}) {
        const response = await fetch(url, {
            credentials: 'same-origin',
            ...opsi
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Terjadi kesalahan pada server.');
        }

        return hasil;
    }

    async function muatKonfigurasiPembayaran() {
        const radioMetode = {
            transfer: checkoutForm.querySelector(
                'input[name="metodePembayaran"][value="Bank Transfer"]'
            ),
            ewallet: checkoutForm.querySelector(
                'input[name="metodePembayaran"][value="E-Wallet"]'
            ),
            qris: checkoutForm.querySelector(
                'input[name="metodePembayaran"][value="QRIS"]'
            )
        };
        const pesanMetode = {
            transfer: document.getElementById('statusMetodeTransfer'),
            ewallet: document.getElementById('statusMetodeEwallet'),
            qris: document.getElementById('statusMetodeQris')
        };

        try {
            const hasil = await ambilJSON(API_KONFIGURASI_PEMBAYARAN);
            konfigurasiMetode = hasil.data.metode || {};

            metodeTersedia.transfer =
                konfigurasiMetode.transfer?.tersedia === true &&
                konfigurasiMetode.transfer?.rekening?.length > 0;
            radioMetode.transfer.disabled = !metodeTersedia.transfer;
            if (!metodeTersedia.transfer) {
                pesanMetode.transfer.textContent =
                    'Rekening tujuan belum dikonfigurasi oleh pemilik toko.';
                radioMetode.transfer.checked = false;
            }

            ['ewallet', 'qris'].forEach(metode => {
                metodeTersedia[metode] =
                    konfigurasiMetode[metode]?.tersedia === true &&
                    (metode !== 'ewallet' ||
                        konfigurasiMetode.ewallet?.tujuan?.length > 0);
                radioMetode[metode].disabled = !metodeTersedia[metode];

                if (!metodeTersedia[metode]) {
                    radioMetode[metode].checked = false;
                    pesanMetode[metode].textContent =
                        'Metode pembayaran sedang dinonaktifkan oleh pemilik toko.';
                }
            });
            tampilkanTujuanPembayaran();
        } catch (error) {
            ['transfer', 'ewallet', 'qris'].forEach(metode => {
                metodeTersedia[metode] = false;
                radioMetode[metode].disabled = true;
                radioMetode[metode].checked = false;
                pesanMetode[metode].textContent =
                    'Informasi pembayaran belum dapat dimuat.';
            });
            console.error('Konfigurasi metode pembayaran gagal dimuat:', error);
            tampilkanTujuanPembayaran();
        }
    }

    // =====================================
    // ALAMAT PENGIRIMAN
    // =====================================

    async function muatAlamat() {
        daftarAlamat.innerHTML = '<p>Memuat alamat pengiriman...</p>';

        let hasil;
        try {
            hasil = await ambilJSON(
                API_PROFIL + 'alamat-list.php'
            );
        } catch (error) {
            daftarAlamat.innerHTML = `<p>${aman(error.message)}</p>`;
            throw error;
        }

        alamatTersedia = hasil.data.items || [];

        if (alamatTersedia.length === 0) {
            daftarAlamat.innerHTML = `
                <p>Belum ada alamat pengiriman.</p>
                <a href="profil.html">Tambah alamat di profil</a>
            `;
            return;
        }

        daftarAlamat.innerHTML = alamatTersedia.map((item, index) => `
            <label class="checkout-address-option">
                <input
                    type="radio"
                    name="alamatCheckout"
                    value="${Number(item.id_alamat)}"
                    ${
                        Number(item.is_utama) === 1 ||
                        (
                            !alamatTersedia.some(a =>
                                Number(a.is_utama) === 1
                            ) && index === 0
                        ) ? 'checked' : ''
                    }
                >

                <span class="checkout-address-info">
                    <span class="checkout-address-heading">
                        <strong>${aman(item.label_alamat)}</strong>
                        ${
                            Number(item.is_utama) === 1
                            ? '<span class="badge-utama">Alamat Utama</span>'
                            : ''
                        }
                    </span>

                    <span>${aman(item.nama_penerima)}</span>
                    <span>${aman(item.no_telp)}</span>
                    <span>
                        ${aman(item.alamat_lengkap)},
                        ${aman(item.kota)},
                        ${aman(item.provinsi)},
                        ${aman(item.kode_pos)}
                    </span>
                </span>
            </label>
        `).join('');

        const terpilih = daftarAlamat.querySelector(
            'input[name="alamatCheckout"]:checked'
        );

        if (terpilih) {
            tampilkanDetailAlamat(terpilih.value);
        }

        daftarAlamat.addEventListener('change', event => {
            if (event.target.name === 'alamatCheckout') {
                tampilkanDetailAlamat(event.target.value);
            }
        });
    }

    function tampilkanDetailAlamat(id) {
        const item = alamatTersedia.find(
            alamat => String(alamat.id_alamat) === String(id)
        );

        if (!item) return;

        const field = {
            namaPenerima: item.nama_penerima,
            telepon: item.no_telp,
            alamat: item.alamat_lengkap,
            kota: item.kota,
            provinsi: item.provinsi,
            kodePos: item.kode_pos
        };

        Object.entries(field).forEach(([idField, nilai]) => {
            const elemen = document.getElementById(idField);

            if (elemen) {
                elemen.value = nilai || '';
            }
        });
    }

    // =====================================
    // PRODUK YANG DIPILIH
    // =====================================

    async function muatKeranjang() {
        orderItems.innerHTML = '<p>Memuat ringkasan pesanan...</p>';

        if (idsUnik.length === 0 || idsUnik.length !== idsPilihan.length) {
            throw new Error(
                'Pilihan produk tidak valid. Kembali ke keranjang dan pilih produk.'
            );
        }

        const hasil = await ambilJSON(
            API_KERANJANG + 'list.php'
        );

        const semuaItem = hasil.data.items || [];

        // Filter berdasarkan ID yang dikirim halaman keranjang.
        keranjangTersedia = semuaItem.filter(item =>
            idsUnik.includes(Number(item.id_keranjang))
        );

        if (keranjangTersedia.length !== idsUnik.length) {
            throw new Error(
                'Ada produk pilihan yang sudah tidak tersedia di keranjang. Silakan kembali dan pilih ulang.'
            );
        }

        if (keranjangTersedia.length === 0) {
            throw new Error('Tidak ada produk yang dipilih.');
        }

        let subtotal = 0;

        orderItems.innerHTML = keranjangTersedia.map(item => {
            const harga = Number(item.harga_akhir);
            const jumlah = Number(item.jumlah);
            const totalItem = harga * jumlah;

            subtotal += totalItem;

            const srcGambar = gambarProduk(item.gambar);

            return `
                <article class="checkout-item">
                    <div class="checkout-item-visual">
                        ${
                            srcGambar
                            ? `<img
                                src="${aman(srcGambar)}"
                                alt="${aman(item.nama_produk)}"
                                style="width:100%;height:100%;object-fit:cover;"
                            >`
                            : '📦'
                        }
                    </div>

                    <div class="checkout-item-info">
                        <h4>${aman(item.nama_produk)}</h4>

                        <p>Varian: ${aman(item.label_varian || 'Satu Ukuran')}</p>
                        <p>Jumlah: ${jumlah}</p>
                        <p>${rupiah(harga)}</p>
                    </div>

                    <strong class="checkout-item-total">
                        ${rupiah(totalItem)}
                    </strong>
                </article>
            `;
        }).join('');

        subtotalElement.textContent = rupiah(subtotal);
        totalElement.textContent = rupiah(subtotal);
        tampilkanTujuanPembayaran();

        tombolPesan.disabled = false;
    }

    // =====================================
    // KONFIRMASI PESANAN
    // =====================================

    checkoutForm.addEventListener('submit', async event => {
        event.preventDefault();
        await konfirmasiPesanan();
    });

    async function konfirmasiPesanan() {
        if (keranjangTersedia.length === 0) {
            window.sportshopNotifications.toast('Tidak ada produk yang dipilih.');
            return;
        }

        const alamatTerpilih = daftarAlamat.querySelector(
            'input[name="alamatCheckout"]:checked'
        );

        if (!alamatTerpilih) {
            window.sportshopNotifications.toast('Silakan pilih alamat pengiriman.');
            return;
        }

        const metode = checkoutForm.querySelector(
            'input[name="metodePembayaran"]:checked'
        );

        if (!metode) {
            window.sportshopNotifications.toast('Silakan pilih metode pembayaran.');
            return;
        }

        const metodeMapping = {
            'Bank Transfer': 'transfer',
            'E-Wallet': 'ewallet',
            'QRIS': 'qris'
        };

        const metodeAPI = metodeMapping[metode.value];

        if (!metodeAPI) {
            window.sportshopNotifications.toast('Metode pembayaran tidak valid.');
            return;
        }

        if (!metodeTersedia[metodeAPI]) {
            window.sportshopNotifications.toast(
                'Metode pembayaran ini belum dikonfigurasi oleh pemilik toko. ' +
                'Silakan pilih metode lain.'
            );
            return;
        }

        const pilihanEwallet = document.getElementById('penyediaEwallet');
        const rekeningTransfer = konfigurasiMetode.transfer?.rekening || [];
        const pilihanBank = document.getElementById('bankTransferTujuan');
        const penyediaPembayaran = metodeAPI === 'ewallet'
            ? pilihanEwallet?.value
            : metodeAPI === 'transfer'
                ? (pilihanBank?.value || rekeningTransfer[0]?.provider)
                : 'QRIS';

        if (!penyediaPembayaran) {
            window.sportshopNotifications.toast('Tujuan pembayaran belum tersedia.');
            return;
        }

        const konfirmasi = await window.sportshopNotifications.confirm(
            `Kamu akan memesan ${keranjangTersedia.length} produk terpilih. Lanjutkan?`,
            { confirmText: 'Lanjut ke pembayaran' }
        );

        if (!konfirmasi) return;

        const selesaiTombol = window.sportshopLoading.button(
            tombolPesan,
            'Memproses pesanan...'
        );
        const selesaiOverlay = window.sportshopLoading.overlay(
            'Memproses pesanan dan menyiapkan pembayaran...'
        );

        try {
            const hasil = await ambilJSON(
                API_PESANAN + 'checkout.php',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        id_alamat: Number(alamatTerpilih.value),
                        metode_pembayaran: metodeAPI,
                        penyedia_pembayaran: penyediaPembayaran,

                        // Kirim ID keranjang yang dipilih saja.
                        id_keranjang: keranjangTersedia.map(
                            item => Number(item.id_keranjang)
                        )
                    })
                }
            );

            window.sportshopNotifications.toast(hasil.pesan || 'Pesanan berhasil dibuat.');

            window.location.href = 'riwayat-pesanan.html';

        } catch (error) {
            console.error('Checkout gagal:', error);
            window.sportshopNotifications.toast(error.message);
        } finally {
            await Promise.all([selesaiTombol(), selesaiOverlay()]);
        }
    }

    checkoutForm.addEventListener('change', event => {
        if (event.target.name === 'metodePembayaran') {
            tampilkanTujuanPembayaran();
        }
    });

    // =====================================
    // INISIALISASI
    // =====================================

    async function mulaiCheckout() {
        tombolPesan.disabled = true;

        try {
            await Promise.all([
                muatAlamat(),
                muatKeranjang(),
                muatKonfigurasiPembayaran()
            ]);
        } catch (error) {
            console.error(error);

            orderItems.innerHTML = `
                <p>${aman(error.message)}</p>
                <a href="keranjang.html">Kembali ke keranjang</a>
            `;

            tombolPesan.disabled = true;
        }
    }

    mulaiCheckout();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarCheckout, { once: true });
} else {
    iniciarCheckout();
}
