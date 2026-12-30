document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('detailContainer');

    const parameter = new URLSearchParams(window.location.search);
    const idTransaksi = Number(parameter.get('id_transaksi'));

    function aman(teks) {
        return String(teks ?? '').replace(/[&<>"']/g, karakter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[karakter]);
    }

    function rupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    }

    function tanggal(nilai) {
        if (!nilai) return '-';

        return new Date(nilai).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    function tahapStatus(status) {
        const tahapan = [
            'Dipesan',
            'Dibayar',
            'Diproses',
            'Dikirim',
            'Selesai'
        ];

        const posisi = {
            'belum dibayar': 0,
            'transaksi berhasil': 1,
            'diproses': 2,
            'dikirim': 3,
            'selesai': 4
        };

        return {
            tahapan,
            aktif: posisi[status] ?? -1
        };
    }

    function tampilkanTracking(status) {
        const tracking = tahapStatus(status);

        if (status === 'dibatalkan') {
            return `
                <div class="status-note">
                    Pesanan ini telah dibatalkan.
                </div>
            `;
        }

        return `
            <div class="tracking">
                ${tracking.tahapan.map((nama, index) => `
                    <div class="step ${index <= tracking.aktif ? 'done' : ''}">
                        <div class="circle"></div>
                        <span>${nama}</span>
                    </div>
                `).join('')}
            </div>
            <div class="status-note">
                ${tracking.aktif >= 0
                    ? `Pesanan kamu saat ini: ${tracking.tahapan[tracking.aktif]}.`
                    : 'Status pesanan belum tersedia.'}
            </div>
        `;
    }

    function tampilkanPesanan(data) {
        const pesanan = data.pesanan;
        const items = data.items || [];
        const pembayaran = data.pembayaran;

        const produkHTML = items.map(item => `
    <div class="product">
        ${item.gambar
            ? `<img src="../../uploads/products/${encodeURIComponent(item.gambar)}"
                   alt="${aman(item.nama_produk)}">`
            : '<img src="https://placehold.co/100x100?text=Produk" alt="Produk">'}

        <div class="product-info">
            <strong>${aman(item.nama_produk)}</strong>

            <small>
                Varian: ${aman(item.varian_snapshot || 'Satu Ukuran')}
            </small>

            <small>
                ${Number(item.jumlah)} produk ×
                ${rupiah(item.harga_satuan)}
            </small>
        </div>

        <div class="price">${rupiah(item.subtotal)}</div>
    </div>
`).join('');

        const alamat = [
            pesanan.alamat_pengiriman,
            pesanan.kota_pengiriman,
            pesanan.provinsi_pengiriman,
            pesanan.kode_pos_pengiriman
        ].filter(Boolean).join(', ');

        container.innerHTML = `
            <section class="panel">
                <div class="order-code">
                    ${aman(pesanan.kode_transaksi)}
                </div>
                <p class="muted">
                    Tanggal pesanan: ${tanggal(pesanan.tanggal)}
                </p>

                <h3 class="section-title">Status Pesanan</h3>
                ${tampilkanTracking(pesanan.status_transaksi)}

                ${pesanan.no_resi ? `
                    <div class="detail-row">
                        <span>Nomor Resi</span>
                        <strong>${aman(pesanan.no_resi)}</strong>
                    </div>
                ` : ''}
            </section>

            <section class="panel">
                <h3 class="section-title">Produk Pesanan</h3>
                ${produkHTML || '<p class="muted">Tidak ada produk.</p>'}
                <div class="detail-row" style="margin-top:20px">
                    <span>Total Pesanan</span>
                    <strong>${rupiah(pesanan.total)}</strong>
                </div>
            </section>

            <div class="details">
                <section class="panel">
                    <h3 class="section-title">Informasi Pengiriman</h3>
                    <div class="detail-row">
                        <span>Nama Penerima</span>
                        <strong>${aman(pesanan.nama_penerima || '-')}</strong>
                    </div>
                    <div class="detail-row">
                        <span>Telepon</span>
                        <strong>${aman(pesanan.telepon_penerima || '-')}</strong>
                    </div>
                    <div class="detail-row">
                        <span>Alamat</span>
                        <strong>${aman(alamat || '-')}</strong>
                    </div>
                </section>

                <section class="panel">
                    <h3 class="section-title">Informasi Pembayaran</h3>
                    <div class="detail-row">
                        <span>Metode</span>
                        <strong>${aman(pembayaran?.metode || '-')}</strong>
                    </div>
                    <div class="detail-row">
                        <span>Status Pembayaran</span>
                        <strong>${aman(pembayaran?.status_pembayaran || '-')}</strong>
                    </div>
                    <div class="detail-row">
                        <span>Jumlah Bayar</span>
                        <strong>${rupiah(pembayaran?.jumlah_bayar || 0)}</strong>
                    </div>
                    <div class="detail-row">
                        <span>Tanggal Bayar</span>
                        <strong>${tanggal(pembayaran?.tanggal_bayar)}</strong>
                    </div>
                </section>
            </div>
        `;
    }

    async function muatDetail() {
        if (!idTransaksi || idTransaksi <= 0) {
            container.innerHTML = `
                <div class="panel error">
                    ID transaksi tidak valid.
                </div>
            `;
            return;
        }

        try {
            const response = await fetch(
                `../../api/pesanan/detail.php?id_transaksi=${idTransaksi}`,
                { credentials: 'same-origin' }
            );

            const hasil = await response.json();

            if (!response.ok || !hasil.sukses) {
                throw new Error(hasil.pesan || 'Gagal memuat detail pesanan.');
            }

            tampilkanPesanan(hasil.data);

        } catch (error) {
            container.innerHTML = `
                <div class="panel error">
                    ${aman(error.message)}
                </div>
            `;
        }
    }

    muatDetail();
});
