document.addEventListener('DOMContentLoaded', () => {
    const ordersList = document.querySelector('.orders-list');
    const API = '../../api/pesanan/riwayat.php';

    if (!ordersList) return;

    // =========================
    // FORMAT DATA
    // =========================

    function formatRupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    }

    function formatTanggal(tanggal) {
        return new Date(tanggal).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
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

    function statusPesanan(status) {
        const daftar = {
            'belum dibayar': ['Menunggu Bayar', 'status-menunggu'],
            'transaksi berhasil': ['Dibayar', 'status-dibayar'],
            'diproses': ['Diproses', 'status-diproses'],
            'dikirim': ['Dikirim', 'status-dikirim'],
            'selesai': ['Selesai', 'status-selesai'],
            'dibatalkan': ['Dibatalkan', 'status-dibatalkan']
        };

        return daftar[status] || [status, ''];
    }

    // =========================
    // TAMPILKAN RIWAYAT PESANAN
    // =========================

    function renderPesanan(items) {
        if (!items || !items.length) {
            ordersList.innerHTML = '<p>Belum ada pesanan.</p>';
            return;
        }

        ordersList.innerHTML = items.map(pesanan => {
            let [labelStatus, classStatus] =
                statusPesanan(pesanan.status_transaksi);

            const pembayaranDitolak = pesanan.status_verifikasi === 'ditolak';
            const pembayaranMenungguVerifikasi =
                pesanan.status_verifikasi === 'menunggu' &&
                Number(pesanan.konfirmasi_pelanggan) === 1;

            if (pembayaranDitolak) {
                labelStatus = 'Pembayaran Ditolak';
                classStatus = 'status-ditolak';
            } else if (pembayaranMenungguVerifikasi) {
                labelStatus = 'Menunggu Verifikasi';
                classStatus = 'status-menunggu';
            }

            const catatanPenolakan = pembayaranDitolak
                ? `
                    <div class="payment-rejection-note">
                        <strong>Alasan penolakan admin</strong>
                        <p>${escapeHTML(pesanan.catatan_admin || 'Bukti pembayaran ditolak. Silakan unggah ulang bukti pembayaran.')}</p>
                    </div>
                  `
                : '';

            const produkHTML = (pesanan.items || []).map(produk => `
                <div class="order-product">
                    <div class="order-product-placeholder">
                        ${produk.gambar
                            ? `<img src="../../uploads/products/${encodeURIComponent(produk.gambar)}" alt="${escapeHTML(produk.nama_produk)}">`
                            : '📦'}
                    </div>

                    <div class="order-product-info">
                        <h3>${escapeHTML(produk.nama_produk)}</h3>
                        <p>Jumlah: ${Number(produk.jumlah)} produk</p>
                        <p>Harga satuan: ${formatRupiah(produk.harga_satuan)}</p>
                    </div>

                    <div class="order-product-price">
                        <strong>${formatRupiah(produk.subtotal)}</strong>

                        ${pesanan.status_transaksi === 'selesai' && produk.id_detail && !produk.retur_aktif ? `
                            <button type="button"
                                class="order-action tombol-ajukan-retur"
                                data-id-detail="${Number(produk.id_detail)}"
                                data-nama="${escapeHTML(produk.nama_produk)}">
                                Ajukan Retur
                            </button>
                        ` : ''}
                    </div>
                </div>
            `).join('');

            const tombolBayar =
                pesanan.status_transaksi === 'belum dibayar'
                ? `<a href="konfirmasi-pembayaran.html?id_transaksi=${Number(pesanan.id_transaksi)}" class="order-action primary">${pembayaranDitolak ? 'Upload Ulang Bukti' : 'Bayar Sekarang'}</a>`
                : '';

const tombolAduan =
    !['belum dibayar', 'dibatalkan'].includes(pesanan.status_transaksi)
    && !pesanan.aduan_menunggu
                ? `<button type="button"
                    class="order-action tombol-ajukan-aduan"
                    data-id="${Number(pesanan.id_transaksi)}">
                    Ajukan Aduan
                   </button>`
                : '';

            return `
                <article class="order-card">
                    <header class="order-card-header">
                        <div class="order-identity">
                            <span class="order-number">
                                ${escapeHTML(pesanan.kode_transaksi)}
                            </span>
                            <span class="order-date">
                                ${formatTanggal(pesanan.tanggal)}
                            </span>
                        </div>

                        <span class="order-status ${classStatus}">
                            ${escapeHTML(labelStatus)}
                        </span>
                    </header>

                    ${catatanPenolakan}

                    <div class="order-products">
                        ${produkHTML}
                    </div>

                    <footer class="order-card-footer">
                        <div class="order-total">
                            <span>Total Pesanan</span>
                            <strong>${formatRupiah(pesanan.total)}</strong>
                        </div>

                        <div class="order-actions">
                            <a href="detail-pesanan.html?id_transaksi=${Number(pesanan.id_transaksi)}"
                            class="order-action">
                                Detail Pesanan
                            </a>

                            ${tombolBayar}
                            ${tombolAduan}
                        </div>
                    </footer>
                </article>
            `;
        }).join('');
    }

    // =========================
    // AMBIL RIWAYAT PESANAN
    // =========================

    async function muatPesanan() {
        try {
            const response = await fetch(API, {
                credentials: 'same-origin'
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengambil pesanan.');
            }

            renderPesanan(hasil.data.items);
        } catch (error) {
            ordersList.innerHTML =
                `<p>Gagal memuat pesanan: ${escapeHTML(error.message)}</p>`;
        }
    }

    // =========================
    // AJUKAN RETUR
    // =========================

    
function ajukanRetur(idDetail, namaProduk, tombol) {
    // Cegah modal terbuka dua kali.
    if (document.getElementById('modalAjukanRetur')) return;

    const modal = document.createElement('div');
    modal.id = 'modalAjukanRetur';

    modal.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(0, 0, 0, 0.55);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
    `;

    modal.innerHTML = `
        <div style="
            background: white;
            width: 100%;
            max-width: 480px;
            padding: 24px;
            border-radius: 12px;
            max-height: 90vh;
            overflow-y: auto;
        ">
            <h2 style="margin-top: 0;">Ajukan Retur</h2>

            <p style="color: #666;">
                Produk: <strong>${escapeHTML(namaProduk)}</strong>
            </p>

            <form id="formAjukanRetur">
                <label for="alasanRetur">Alasan retur</label>
                <textarea
                    id="alasanRetur"
                    required
                    maxlength="500"
                    placeholder="Jelaskan alasan pengembalian produk..."
                    style="
                        display: block;
                        width: 100%;
                        min-height: 90px;
                        box-sizing: border-box;
                        padding: 10px;
                        margin: 8px 0 16px;
                    "
                ></textarea>

                <label for="keteranganRetur">
                    Keterangan tambahan (opsional)
                </label>
                <textarea
                    id="keteranganRetur"
                    maxlength="1000"
                    placeholder="Tambahkan informasi jika diperlukan..."
                    style="
                        display: block;
                        width: 100%;
                        min-height: 75px;
                        box-sizing: border-box;
                        padding: 10px;
                        margin: 8px 0 16px;
                    "
                ></textarea>

                <label for="fotoRetur">Foto bukti retur</label>
                <input
                    type="file"
                    id="fotoRetur"
                    accept="image/jpeg,image/png"
                    required
                    style="display: block; margin: 10px 0 20px;"
                >

                <p style="font-size: 13px; color: #777;">
                    Format JPG atau PNG, maksimal 5 MB.
                </p>

                <div style="
                    display: flex;
                    gap: 10px;
                    margin-top: 20px;
                ">
                    <button
                        type="button"
                        id="batalRetur"
                        style="
                            flex: 1;
                            padding: 12px;
                            cursor: pointer;
                        "
                    >
                        Batal
                    </button>

                    <button
                        type="submit"
                        id="kirimRetur"
                        style="
                            flex: 1;
                            padding: 12px;
                            background: #222;
                            color: white;
                            border: none;
                            border-radius: 6px;
                            cursor: pointer;
                        "
                    >
                        Kirim Pengajuan
                    </button>
                </div>
            </form>
        </div>
    `;

    document.body.appendChild(modal);

    const form = modal.querySelector('#formAjukanRetur');
    const inputFoto = modal.querySelector('#fotoRetur');
    const tombolKirim = modal.querySelector('#kirimRetur');

    function tutupModal() {
        modal.remove();
    }

    modal.querySelector('#batalRetur').addEventListener('click', tutupModal);

    modal.addEventListener('click', event => {
        if (event.target === modal) {
            tutupModal();
        }
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();

        const alasan = modal.querySelector('#alasanRetur').value.trim();
        const keterangan = modal.querySelector('#keteranganRetur').value.trim();
        const foto = inputFoto.files[0];

        if (!alasan) {
            window.sportshopNotifications.toast('Alasan retur wajib diisi.');
            return;
        }

        if (!foto) {
            window.sportshopNotifications.toast('Foto bukti retur wajib dipilih.');
            return;
        }

        const tipeDiizinkan = ['image/jpeg', 'image/png'];

        if (!tipeDiizinkan.includes(foto.type)) {
            window.sportshopNotifications.toast('Foto harus berformat JPG atau PNG.');
            return;
        }

        if (foto.size > 5 * 1024 * 1024) {
            window.sportshopNotifications.toast('Ukuran foto maksimal 5 MB.');
            return;
        }

        const formData = new FormData();
        formData.append('id_detail', idDetail);
        formData.append('alasan', alasan);
        formData.append('keterangan', keterangan);
        formData.append('bukti_retur', foto);

        tombolKirim.disabled = true;
        tombolKirim.textContent = 'Mengirim...';

        try {
            const response = await fetch('../../api/retur/tambah.php', {
                method: 'POST',
                credentials: 'same-origin',
                body: formData
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengajukan retur.');
            }

            tutupModal();

            window.sportshopNotifications.toast('Pengajuan retur berhasil dikirim.');

            if (typeof window.muatRiwayatRetur === 'function') {
                window.muatRiwayatRetur();
                await muatPesanan();
            }

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
            tombolKirim.disabled = false;
            tombolKirim.textContent = 'Kirim Pengajuan';
        }
    });
}


    // =========================
    // EVENT TOMBOL ADUAN & RETUR
    // =========================

    ordersList.addEventListener('click', async event => {
        const tombol = event.target.closest(
            '.tombol-ajukan-aduan, .tombol-ajukan-retur'
        );

        if (!tombol) return;

        // TOMBOL RETUR
        if (tombol.classList.contains('tombol-ajukan-retur')) {
            ajukanRetur(
                Number(tombol.dataset.idDetail),
                tombol.dataset.nama,
                tombol
            );

            return;
        }

        // TOMBOL ADUAN
        const idTransaksi = Number(tombol.dataset.id);

        const isiAduan = await window.sportshopNotifications.prompt(
            'Tuliskan aduan atau keluhan kamu mengenai pesanan ini:'
        );

        if (isiAduan === null) return;

        if (!isiAduan.trim()) {
            window.sportshopNotifications.toast('Isi aduan tidak boleh kosong.');
            return;
        }

        tombol.disabled = true;
        tombol.textContent = 'MENGIRIM...';

        try {
            const response = await fetch('../../api/aduan/tambah.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_transaksi: idTransaksi,
                    isi_aduan: isiAduan.trim()
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal mengirim aduan.');
            }

            window.sportshopNotifications.toast('Aduan berhasil dikirim kepada Admin Online.');

            if (typeof window.muatRiwayatAduan === 'function') {
                window.muatRiwayatAduan();
                await muatPesanan();
            }

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
        } finally {
            tombol.disabled = false;
            tombol.textContent = 'Ajukan Aduan';
        }
    });

    // MULAI MEMUAT PESANAN
    muatPesanan();
});
