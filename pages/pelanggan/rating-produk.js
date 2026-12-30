document.addEventListener('DOMContentLoaded', () => {
    const productSelect = document.getElementById('ratingProduct');
    const ratingForm = document.querySelector('.rating-form') ||
        document.querySelector('form');

    const imageBox = document.querySelector('.rated-product-image');
    const productName = document.querySelector('.rated-product-name');
    const productPrice = document.querySelector('.rated-product-price');
    const normalPrice = document.querySelector('.rated-product-normal-price');

    const reviewInput = document.getElementById('ratingReview');
    const submitButton = document.querySelector('.rating-submit');

    let produkTersedia = [];

    function rupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Number(angka) || 0);
    }

    async function ambilJSON(url, options = {}) {
        const response = await fetch(url, {
            credentials: 'same-origin',
            ...options
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
            throw new Error(hasil.pesan || 'Terjadi kesalahan.');
        }

        return hasil;
    }

    function updateSelectedProduct() {
        const idDetail = Number(productSelect.value);

        const produk = produkTersedia.find(
            item => Number(item.id_detail) === idDetail
        );

        if (!produk) return;

        productName.textContent = produk.nama_produk;
        productPrice.textContent = rupiah(produk.harga_satuan);
        normalPrice.textContent = '';

        imageBox.replaceChildren();

        if (produk.gambar) {
            const img = document.createElement('img');

            img.src = `../../uploads/products/${encodeURIComponent(produk.gambar)}`;
            img.alt = produk.nama_produk;
            img.onerror = () => {
                imageBox.textContent = '👟';
            };

            imageBox.appendChild(img);
        } else {
            imageBox.textContent = '👟';
        }
    }

    async function muatProdukTersedia() {
        try {
            const hasil = await ambilJSON('../../api/rating/daftar.php');

            produkTersedia = hasil.data.items || [];

            productSelect.innerHTML = '';

            if (produkTersedia.length === 0) {
                productSelect.innerHTML =
                    '<option value="">Belum ada produk yang bisa dinilai</option>';

                submitButton.disabled = true;
                productName.textContent = 'Belum ada produk';
                productPrice.textContent = '-';
                normalPrice.textContent = '';
                imageBox.textContent = '👟';

                return;
            }

            produkTersedia.forEach(produk => {
                const option = document.createElement('option');

                option.value = produk.id_detail;
                option.textContent =
                    `${produk.nama_produk} — ${produk.kode_transaksi}`;

                productSelect.appendChild(option);
            });

            submitButton.disabled = false;
            updateSelectedProduct();

        } catch (error) {
            console.error(error);
            window.sportshopNotifications.toast(error.message);
        }
    }

    productSelect.addEventListener('change', updateSelectedProduct);

    submitButton.addEventListener('click', async () => {
        const idDetail = Number(productSelect.value);
        const ratingTerpilih = document.querySelector(
            'input[name="rating"]:checked'
        );
        const ulasan = reviewInput.value.trim();

        if (!idDetail) {
            window.sportshopNotifications.toast('Pilih produk terlebih dahulu.');
            return;
        }

        if (!ratingTerpilih) {
            window.sportshopNotifications.toast('Silakan pilih rating bintang 1 sampai 5.');
            return;
        }

        if (!ulasan) {
            window.sportshopNotifications.toast('Ulasan wajib diisi.');
            reviewInput.focus();
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = 'MENGIRIM...';

        try {
            const hasil = await ambilJSON('../../api/rating/tambah.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    id_detail: idDetail,
                    rating: Number(ratingTerpilih.value),
                    ulasan: ulasan
                })
            });

            window.sportshopNotifications.toast(hasil.pesan || 'Rating berhasil dikirim.');

            reviewInput.value = '';
            document.querySelectorAll('input[name="rating"]').forEach(input => {
                input.checked = false;
            });

            await muatProdukTersedia();

        } catch (error) {
            window.sportshopNotifications.toast(error.message);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'KIRIM PENILAIAN';
        }
    });

    muatProdukTersedia();
});
