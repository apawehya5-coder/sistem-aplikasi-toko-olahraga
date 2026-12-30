document.addEventListener('DOMContentLoaded', () => {
    const API_DETAIL = '../../api/pesanan/detail.php';
    const API_UPLOAD = '../../api/pembayaran/upload-bukti.php';
    const API_METODE = '../../api/pembayaran/konfigurasi-publik.php';
    const API_BUKTI = '../../api/pembayaran/bukti.php';

    const params = new URLSearchParams(window.location.search);
    const idTransaksi = params.get('id_transaksi');

    const nomorPesanan = document.getElementById('nomorPesanan');
    const totalTagihan = document.getElementById('totalTagihan');
    const metodePembayaran = document.getElementById('metodePembayaran');
    const labelInformasiTujuan = document.getElementById('labelInformasiTujuan');
    const informasiTujuan = document.getElementById('informasiTujuan');
    const catatanPembayaran = document.getElementById('catatanPembayaran');
    const statusPembayaran = document.getElementById('statusPembayaran');
    const tombolKonfirmasi = document.getElementById('tombolKonfirmasi');
    const inputBukti = document.getElementById('buktiPembayaranKonfirmasi');
    const teksUpload = document.getElementById('teksUpload');
    const statusFile = document.getElementById('statusFile');
    const uploadBox = document.querySelector('.upload-box');
    const previewBukti = document.getElementById('previewBukti');
    const gambarPreviewBukti = document.getElementById('gambarPreviewBukti');
    const buktiTerkirim = document.getElementById('buktiTerkirim');

    let dataPembayaran = null;
    let konfigurasiMetode = null;
    let fileTerpilih = null;
    let urlPreview = null;

    function rupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    }

    async function ambilJSON(url, opsi = {}) {
        const response = await fetch(url, {
            credentials: 'same-origin',
            cache: 'no-store',
            ...opsi
        });
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Permintaan gagal diproses.');
        }

        return hasil;
    }

    function tampilkanStatus(status) {
        const menunggu = document.getElementById('statusMenunggu');
        const dibayar = document.getElementById('statusDibayar');
        const diproses = document.getElementById('statusDiproses');

        [menunggu, dibayar, diproses].forEach(el => {
            el.classList.remove('active');
        });

        if (status === 'belum dibayar') {
            menunggu.classList.add('active');
            statusPembayaran.textContent = 'Menunggu pembayaran dari pelanggan.';
        } else if (status === 'transaksi berhasil') {
            menunggu.classList.add('active');
            dibayar.classList.add('active');
            statusPembayaran.textContent = 'Pembayaran telah diverifikasi Admin Online.';
        } else if (['diproses', 'dikirim', 'selesai'].includes(status)) {
            menunggu.classList.add('active');
            dibayar.classList.add('active');
            diproses.classList.add('active');
            statusPembayaran.textContent = 'Pesanan sedang diproses atau telah diselesaikan.';
        } else {
            statusPembayaran.textContent = 'Status pesanan: ' + status;
        }
    }

    function tambahBarisTujuan(label, nilai, className = '') {
        const baris = document.createElement('div');
        if (className) baris.className = className;

        const nama = document.createElement('strong');
        nama.textContent = `${label}: `;
        const teks = document.createElement('span');
        teks.textContent = nilai;
        baris.append(nama, teks);
        informasiTujuan.appendChild(baris);
    }

    function tampilkanTujuan() {
        informasiTujuan.replaceChildren();

        const metode = dataPembayaran.metode;
        const dataMetode = konfigurasiMetode?.[metode];
        const penyediaTersimpan = dataPembayaran.penyedia_pembayaran;

        if (metode === 'transfer') {
            labelInformasiTujuan.textContent = 'Rekening tujuan';
            const rekening = (dataMetode?.rekening || []).find(
                item => item.provider === penyediaTersimpan
            );

            if (rekening) {
                tambahBarisTujuan('Nama bank', `Bank ${rekening.bank}`);
                tambahBarisTujuan('Nomor rekening', rekening.nomor_rekening);
                tambahBarisTujuan('Nama pemilik', rekening.nama_pemilik);
                tambahBarisTujuan('Total pembayaran', rupiah(dataPembayaran.jumlah_bayar));
                catatanPembayaran.textContent = rekening.dummy
                    ? 'Data rekening ini hanya contoh dan bukan untuk transaksi sungguhan. Jangan melakukan transfer ke nomor ini.'
                    : 'Transfer sesuai nominal tagihan, unggah bukti pembayaran, lalu tunggu verifikasi Admin Online.';
            } else {
                tambahBarisTujuan(
                    'Informasi',
                    'Tujuan rekening tidak tercatat pada pesanan ini.'
                );
                tambahBarisTujuan('Total pembayaran', rupiah(dataPembayaran.jumlah_bayar));
                catatanPembayaran.textContent =
                    'Hubungi Admin toko untuk memastikan tujuan pembayaran sebelum melakukan transfer.';
            }
            return;
        }

        if (metode === 'qris') {
            labelInformasiTujuan.textContent = 'QRIS toko';
            const kartu = document.createElement('div');
            kartu.className = 'qris-detail';
            const gambar = document.createElement('img');
            const gambarUrl = dataMetode?.gambar_url;

            if (gambarUrl) {
                gambar.src = gambarUrl;
                gambar.alt = dataMetode?.aktif === true
                    ? `QRIS resmi ${dataMetode.nama_toko}`
                    : 'Placeholder QRIS, bukan kode pembayaran';
                gambar.loading = 'lazy';
            } else {
                gambar.alt = 'Placeholder QRIS, bukan kode pembayaran';
            }

            kartu.appendChild(gambar);
            informasiTujuan.appendChild(kartu);
            tambahBarisTujuan('Nama toko', dataMetode?.nama_toko || 'OLAHRAGA');
            tambahBarisTujuan('Total pembayaran', rupiah(dataPembayaran.jumlah_bayar));
            tambahBarisTujuan(
                'Petunjuk',
                dataMetode?.aktif === true
                    ? 'Pindai QRIS toko melalui aplikasi yang mendukung QRIS.'
                    : 'QRIS resmi belum tersedia; gambar ini hanya placeholder.'
            );
            catatanPembayaran.textContent = dataMetode?.aktif === true
                ? 'Setelah pembayaran berhasil, unggah bukti pembayaran untuk diperiksa Admin Online.'
                : 'Gambar ini hanya placeholder dan bukan QRIS aktif. Jangan melakukan pembayaran menggunakan gambar ini.';
            return;
        }

        if (metode === 'ewallet') {
            labelInformasiTujuan.textContent = 'Tujuan E-Wallet';
            const tujuan = (dataMetode?.tujuan || []).find(
                item => item.penyedia === penyediaTersimpan
            );

            if (tujuan) {
                tambahBarisTujuan('Penyedia', tujuan.penyedia);
                tambahBarisTujuan('Nama pemilik akun', tujuan.nama_pemilik);
                tambahBarisTujuan('Nomor/ID tujuan', tujuan.nomor_tujuan);
                tambahBarisTujuan('Total pembayaran', rupiah(dataPembayaran.jumlah_bayar));
                catatanPembayaran.textContent = tujuan.dummy
                    ? 'Data tujuan ini hanya contoh dan bukan untuk transaksi sungguhan. Jangan mengirim uang ke nomor ini.'
                    : 'Bayar sesuai nominal tagihan dan unggah bukti pembayaran untuk diverifikasi Admin Online.';
            } else {
                tambahBarisTujuan('Penyedia', penyediaTersimpan || 'Tidak tercatat');
                tambahBarisTujuan(
                    'Informasi',
                    'Tujuan E-Wallet tidak tercatat pada pesanan ini.'
                );
                tambahBarisTujuan('Total pembayaran', rupiah(dataPembayaran.jumlah_bayar));
                catatanPembayaran.textContent =
                    'Hubungi Admin toko untuk memastikan tujuan pembayaran sebelum melakukan pembayaran.';
            }
            return;
        }

        labelInformasiTujuan.textContent = 'Tujuan pembayaran';
        informasiTujuan.textContent = 'Metode pembayaran tidak dikenali.';
        catatanPembayaran.textContent = '';
    }

    function setStatusFile(pesan, error = false) {
        statusFile.textContent = pesan;
        statusFile.classList.toggle('error', error);
    }

    function bersihkanPreview() {
        if (urlPreview) {
            URL.revokeObjectURL(urlPreview);
            urlPreview = null;
        }

        gambarPreviewBukti.removeAttribute('src');
        previewBukti.hidden = true;
    }

    function tampilkanBuktiTerkirim() {
        buktiTerkirim.replaceChildren();
        const adaBukti = Boolean(dataPembayaran.bukti_pembayaran);

        if (!adaBukti) {
            buktiTerkirim.hidden = true;
            return;
        }

        const tautan = document.createElement('a');
        tautan.href = `${API_BUKTI}?id_pembayaran=${
            encodeURIComponent(dataPembayaran.id_pembayaran)
        }`;
        tautan.target = '_blank';
        tautan.rel = 'noopener noreferrer';
        tautan.textContent = 'Lihat bukti yang sudah dikirim';
        buktiTerkirim.append('Bukti tersimpan. ', tautan);
        buktiTerkirim.hidden = false;
    }

    function aturTampilanPembayaran() {
        if (!dataPembayaran) return;

        const metode = dataPembayaran.metode;
        const namaMetode = {
            transfer: 'Bank Transfer',
            ewallet: 'E-Wallet',
            qris: 'QRIS'
        };
        const statusVerifikasi = dataPembayaran.status_verifikasi;
        const sudahKonfirmasi = Number(dataPembayaran.konfirmasi_pelanggan) === 1;
        const adaBukti = Boolean(dataPembayaran.bukti_pembayaran);
        const sudahMenungguDenganBukti =
            sudahKonfirmasi && statusVerifikasi === 'menunggu' && adaBukti;
        const dapatMengunggah =
            dataPembayaran.status_pembayaran === 'pending' &&
            !sudahMenungguDenganBukti;

        metodePembayaran.textContent = [
            namaMetode[metode] || metode,
            dataPembayaran.penyedia_pembayaran
        ].filter(Boolean).join(' - ');
        tampilkanTujuan();
        tampilkanBuktiTerkirim();

        uploadBox.hidden = !dapatMengunggah;
        inputBukti.disabled = !dapatMengunggah;
        tombolKonfirmasi.disabled = !dapatMengunggah;
        tombolKonfirmasi.textContent = metode === 'transfer'
            ? 'KIRIM BUKTI TRANSFER'
            : 'KIRIM BUKTI PEMBAYARAN';

        if (statusVerifikasi === 'ditolak') {
            statusPembayaran.textContent =
                `Bukti ditolak Admin Online. Unggah ulang bukti yang benar. Alasan: ${
                    dataPembayaran.catatan_admin || 'Tidak ada alasan tercatat.'
                }`;
            setStatusFile('Pilih bukti pembayaran yang baru.');
        } else if (sudahMenungguDenganBukti) {
            tombolKonfirmasi.textContent = 'MENUNGGU VERIFIKASI ADMIN';
            statusPembayaran.textContent =
                'Bukti telah dikirim dan sedang menunggu verifikasi Admin Online.';
        } else if (
            sudahKonfirmasi &&
            statusVerifikasi === 'menunggu' &&
            !adaBukti
        ) {
            statusPembayaran.textContent =
                'Bukti belum tersimpan. Admin tidak dapat menyetujui pembayaran tanpa bukti; unggah bukti yang sudah dimiliki.';
        } else if (dataPembayaran.status_pembayaran === 'lunas') {
            tombolKonfirmasi.disabled = true;
            tombolKonfirmasi.textContent = 'PEMBAYARAN SUDAH DIVERIFIKASI';
            uploadBox.hidden = true;
            statusPembayaran.textContent = 'Pembayaran telah diverifikasi Admin Online.';
        } else {
            setStatusFile('Pilih bukti pembayaran (JPG/JPEG/PNG/WEBP, maksimal 2 MB).');
        }

        if (!namaMetode[metode]) {
            tombolKonfirmasi.disabled = true;
            uploadBox.hidden = true;
        }
    }

    async function muatKonfigurasiMetode() {
        try {
            const hasil = await ambilJSON(API_METODE);
            konfigurasiMetode = hasil.data.metode || {};
        } catch (error) {
            konfigurasiMetode = null;
            console.error('Konfigurasi metode pembayaran gagal dimuat:', error);
        }
    }

    async function muatDetailPesanan() {
        if (!idTransaksi || !/^\d+$/.test(idTransaksi)) {
            window.sportshopNotifications.toast('ID transaksi tidak valid.');
            window.location.href = 'riwayat-pesanan.html';
            return;
        }

        try {
            const [hasilDetail] = await Promise.all([
                ambilJSON(
                    `${API_DETAIL}?id_transaksi=${encodeURIComponent(idTransaksi)}`
                ),
                muatKonfigurasiMetode()
            ]);

            const pesanan = hasilDetail.data.pesanan;
            dataPembayaran = hasilDetail.data.pembayaran;

            if (!dataPembayaran) {
                throw new Error('Data pembayaran tidak ditemukan.');
            }

            nomorPesanan.textContent = pesanan.kode_transaksi;
            totalTagihan.textContent = rupiah(
                dataPembayaran.jumlah_bayar ?? pesanan.total
            );

            tampilkanStatus(pesanan.status_transaksi);
            aturTampilanPembayaran();

            if (dataPembayaran.status_pembayaran === 'lunas') {
                tombolKonfirmasi.disabled = true;
                tombolKonfirmasi.textContent = 'PEMBAYARAN SUDAH DIVERIFIKASI';
                uploadBox.hidden = true;
                statusPembayaran.textContent =
                    'Pembayaran telah diverifikasi Admin Online.';
            }
        } catch (error) {
            window.sportshopNotifications.toast(error.message);
            console.error(error);
        }
    }

    inputBukti.addEventListener('change', () => {
        bersihkanPreview();
        fileTerpilih = inputBukti.files[0] || null;

        if (!fileTerpilih) {
            teksUpload.textContent = 'Unggah bukti pembayaran (JPG/JPEG/PNG/WEBP)';
            setStatusFile('Belum ada file yang dipilih.');
            return;
        }

        const ekstensi = fileTerpilih.name.split('.').pop().toLowerCase();
        const ekstensiDiizinkan = ['jpg', 'jpeg', 'png', 'webp'];
        const mimeDiizinkan = ['image/jpeg', 'image/png', 'image/webp'];

        if (
            fileTerpilih.size <= 0 ||
            fileTerpilih.size > 2 * 1024 * 1024 ||
            !ekstensiDiizinkan.includes(ekstensi) ||
            (fileTerpilih.type && !mimeDiizinkan.includes(fileTerpilih.type))
        ) {
            fileTerpilih = null;
            inputBukti.value = '';
            teksUpload.textContent = 'Unggah bukti pembayaran (JPG/JPEG/PNG/WEBP)';
            setStatusFile(
                'File harus JPG, JPEG, PNG, atau WEBP dan maksimal 2 MB.',
                true
            );
            return;
        }

        teksUpload.textContent = fileTerpilih.name;
        setStatusFile('File siap diunggah.');
        urlPreview = URL.createObjectURL(fileTerpilih);
        gambarPreviewBukti.src = urlPreview;
        previewBukti.hidden = false;
    });

    tombolKonfirmasi.addEventListener('click', async () => {
        if (!dataPembayaran || tombolKonfirmasi.disabled) return;

        if (!fileTerpilih) {
            setStatusFile('Pilih bukti pembayaran yang valid sebelum mengirim.', true);
            inputBukti.click();
            return;
        }

        const konfirmasi = await window.sportshopNotifications.confirm(
            'Pastikan pembayaran sudah dilakukan sesuai nominal tagihan. ' +
            'Bukti akan dikirim untuk pemeriksaan Admin Online.',
            { confirmText: 'Kirim bukti' }
        );

        if (!konfirmasi) return;

        const selesaiTombol = window.sportshopLoading.button(
            tombolKonfirmasi,
            'Mengirim bukti pembayaran...'
        );
        const selesaiOverlay = window.sportshopLoading.overlay(
            'Bukti pembayaran sedang dikirim untuk diverifikasi...'
        );

        try {
            const formData = new FormData();
            formData.append('id_transaksi', idTransaksi);
            formData.append('bukti_pembayaran', fileTerpilih);

            const hasil = await ambilJSON(API_UPLOAD, {
                method: 'POST',
                body: formData
            });

            window.sportshopNotifications.toast(hasil.pesan);
            fileTerpilih = null;
            inputBukti.value = '';
            bersihkanPreview();
            await muatDetailPesanan();
        } catch (error) {
            aturTampilanPembayaran();
            setStatusFile(error.message, true);
            window.sportshopNotifications.toast(error.message);
        } finally {
            await Promise.all([selesaiTombol(), selesaiOverlay()]);
            aturTampilanPembayaran();
        }
    });

    muatDetailPesanan();
});
