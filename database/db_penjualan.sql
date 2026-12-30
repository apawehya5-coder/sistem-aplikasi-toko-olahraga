-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 29 Des 2026 pada 16.30
-- Versi server: 10.11.20-MariaDB
-- Versi PHP: 8.3.38

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Basis data: `db_penjualan`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `aduan_pelanggan`
--

CREATE TABLE `aduan_pelanggan` (
  `id_aduan` int(11) NOT NULL,
  `id_pelanggan` int(11) NOT NULL,
  `id_transaksi` int(11) DEFAULT NULL,
  `id_detail` int(11) DEFAULT NULL,
  `isi_aduan` text NOT NULL,
  `tanggapan_admin` text DEFAULT NULL,
  `status` enum('menunggu','dibalas','ditutup') NOT NULL DEFAULT 'menunggu',
  `tanggal_aduan` timestamp NULL DEFAULT current_timestamp(),
  `tanggal_tanggapan` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `aduan_pelanggan`
--

INSERT INTO `aduan_pelanggan` (`id_aduan`, `id_pelanggan`, `id_transaksi`, `id_detail`, `isi_aduan`, `tanggapan_admin`, `status`, `tanggal_aduan`, `tanggal_tanggapan`) VALUES
(1, 1, NULL, NULL, 'Pengiriman lambat', 'maaf kk', 'dibalas', '2026-12-28 11:05:37', '2026-12-28 18:05:54'),
(2, 4, NULL, NULL, 'tidak sesuai', 'oke', 'dibalas', '2026-12-29 06:21:49', '2026-12-29 13:23:40'),
(3, 1, 19, NULL, 'pesanan lambat', 'maafkan kami', 'dibalas', '2026-12-29 14:56:24', '2026-12-29 21:56:41');

-- --------------------------------------------------------

--
-- Struktur dari tabel `alamat_pengiriman`
--

CREATE TABLE `alamat_pengiriman` (
  `id_alamat` int(10) NOT NULL,
  `id_pelanggan` int(8) NOT NULL,
  `alamat_lengkap` varchar(200) NOT NULL,
  `nama_penerima` varchar(100) NOT NULL,
  `no_telp` varchar(15) NOT NULL,
  `label_alamat` varchar(50) NOT NULL DEFAULT 'Rumah',
  `kota` varchar(100) DEFAULT NULL,
  `provinsi` varchar(100) DEFAULT NULL,
  `kode_pos` varchar(10) DEFAULT NULL,
  `is_utama` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `alamat_pengiriman`
--

INSERT INTO `alamat_pengiriman` (`id_alamat`, `id_pelanggan`, `alamat_lengkap`, `nama_penerima`, `no_telp`, `label_alamat`, `kota`, `provinsi`, `kode_pos`, `is_utama`) VALUES
(1, 1, 'kopo', 'Zaki', '08131839232979', 'Rumah', 'Bandung', 'Jawa Barat', '40975', 1),
(2, 4, 'kopo madesa', 'dimas', '0932131823', 'Rumah', 'bandung', 'jabar', '40233', 1);

-- --------------------------------------------------------

--
-- Struktur dari tabel `detail_transaksi`
--

CREATE TABLE `detail_transaksi` (
  `id_detail` int(11) NOT NULL,
  `id_transaksi` int(8) NOT NULL,
  `id_produk` int(8) NOT NULL,
  `id_varian` int(11) DEFAULT NULL,
  `varian_snapshot` varchar(255) DEFAULT NULL,
  `jumlah` int(11) NOT NULL,
  `harga_satuan` decimal(15,2) NOT NULL,
  `subtotal` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `detail_transaksi`
--

INSERT INTO `detail_transaksi` (`id_detail`, `id_transaksi`, `id_produk`, `id_varian`, `varian_snapshot`, `jumlah`, `harga_satuan`, `subtotal`) VALUES
(22, 17, 12, 37, 'S', 1, 950000.00, 950000.00),
(23, 17, 17, 55, '41', 1, 1425000.00, 1425000.00),
(24, 17, 18, 60, 'White', 1, 323000.00, 323000.00),
(25, 18, 19, 64, 'Red', 1, 882000.00, 882000.00),
(26, 18, 19, 65, 'Blue', 1, 882000.00, 882000.00),
(27, 19, 19, 64, 'Red', 1, 882000.00, 882000.00),
(28, 20, 19, NULL, NULL, 1, 882000.00, 882000.00);

-- --------------------------------------------------------

--
-- Struktur dari tabel `gambar_produk`
--

CREATE TABLE `gambar_produk` (
  `id_gambar` int(11) NOT NULL,
  `id_produk` int(8) NOT NULL,
  `id_varian` int(11) DEFAULT NULL,
  `nama_gambar` varchar(255) NOT NULL,
  `urutan` tinyint(4) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `gambar_produk`
--

INSERT INTO `gambar_produk` (`id_gambar`, `id_produk`, `id_varian`, `nama_gambar`, `urutan`, `created_at`) VALUES
(15, 12, NULL, '800dbbef176105592be24ff6b456e148.webp', 1, '2026-12-28 09:28:34'),
(16, 12, NULL, 'a0fa583855cd8e41ad525406166e0b5a.webp', 2, '2026-12-28 09:28:34'),
(17, 12, NULL, 'caf4bcebf2b982a70db0be71967b2685.webp', 3, '2026-12-28 09:28:34'),
(18, 13, NULL, 'a234ec51540882c902c243ac1ad66e0b.webp', 1, '2026-12-28 10:09:25'),
(19, 13, NULL, 'a27bac2f055d3f9c0163615858ff0e1b.webp', 2, '2026-12-28 10:09:25'),
(20, 13, NULL, '20ed838439ec5cb3de362c5d3736e451.webp', 3, '2026-12-28 10:09:25'),
(21, 14, NULL, 'b18e204eb1190097dc31202a0a91effa.webp', 1, '2026-12-28 10:11:35'),
(22, 14, NULL, '9253e729ef9c3dae8710eb02eab47bb5.webp', 2, '2026-12-28 10:11:35'),
(23, 14, NULL, '190cd5e11505cae81f5b9309fd844d52.webp', 3, '2026-12-28 10:11:35'),
(24, 15, NULL, 'a26438508a99ebbc4f169eca891b291a.webp', 1, '2026-12-28 10:15:40'),
(25, 15, NULL, 'b4803254fa189948d0b28ded5a27074b.webp', 2, '2026-12-28 10:15:40'),
(26, 15, NULL, '0b07bb38be920c5615f00c8e01c20e26.webp', 3, '2026-12-28 10:15:40'),
(27, 16, NULL, '195600ab703b633dc2b764f397bf994a.webp', 1, '2026-12-28 10:19:05'),
(28, 16, NULL, 'ab956271a6530461633188658c9ded0d.webp', 2, '2026-12-28 10:19:05'),
(29, 17, NULL, '2727b2b118f6966ceea4eb62a3692842.webp', 1, '2026-12-28 10:22:04'),
(30, 17, NULL, 'b31d44df50097df761988a9c366639a1.webp', 2, '2026-12-28 10:22:04'),
(31, 17, NULL, 'b7da9ecd64e822a3507f45477c37cedd.webp', 3, '2026-12-28 10:22:04'),
(32, 18, 61, '55074bed1d7b57ebe351f7603f7ddf41.webp', 1, '2026-12-28 10:24:43'),
(33, 18, 59, 'b04b51539edbbb31aa943636ea105988.webp', 2, '2026-12-28 10:24:43'),
(34, 18, NULL, 'bd8ac49738f1c9af73363c51547b64a2.webp', 3, '2026-12-28 10:24:43'),
(35, 19, 64, '86c3a553b9b171d543e5b3bc65d48b9d.webp', 1, '2026-12-28 10:26:43'),
(36, 19, 65, '20c3917ecdd19455b3c0361bc36c51e6.webp', 2, '2026-12-28 10:26:43'),
(37, 19, 66, '56620ee4ba2b38036222a2b57ee37f96.webp', 3, '2026-12-28 10:26:43'),
(38, 20, NULL, '37340b5463f97b3bb8a3eb69b08e436f.webp', 1, '2026-12-28 10:29:15'),
(39, 20, NULL, 'b3ff7a37e509cb14636b59810e189d5b.webp', 2, '2026-12-28 10:29:15'),
(40, 20, NULL, '7bee265fdcec31a35161127fb0fd4104.webp', 3, '2026-12-28 10:29:15'),
(41, 21, NULL, '2624bcc61f42c76e046bcb626500c087.webp', 1, '2026-12-28 10:30:49'),
(42, 21, NULL, 'a500360b28317be9b8a364c68ad39e38.webp', 2, '2026-12-28 10:30:49'),
(43, 22, NULL, 'b5ca40a9473e8e20c83bb576b46f0aaf.jpg', 1, '2026-12-29 06:45:52');

-- --------------------------------------------------------

--
-- Struktur dari tabel `kategori`
--

CREATE TABLE `kategori` (
  `id_kategori` int(8) NOT NULL,
  `nama_kategori` varchar(225) NOT NULL,
  `deskripsi` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `kategori`
--

INSERT INTO `kategori` (`id_kategori`, `nama_kategori`, `deskripsi`) VALUES
(5, 'Footwear', 'Sepatu olahraga untuk latihan dan aktivitas sehari-hari.'),
(6, 'Apparel', 'Pakaian olahraga yang nyaman dan mendukung performa.'),
(7, 'Fitness', 'Peralatan olahraga untuk latihan kekuatan dan kebugaran.'),
(8, 'Bikes', 'Sepeda dan perlengkapan untuk aktivitas bersepeda.'),
(10, 'Ski Equipment', 'Peralatan untuk aktivitas ski dan olahraga musim dingin.'),
(11, 'Soccer', ''),
(12, 'Running', ''),
(13, 'Badminton', ''),
(14, 'Padel', '');

-- --------------------------------------------------------

--
-- Struktur dari tabel `keranjang`
--

CREATE TABLE `keranjang` (
  `id_keranjang` int(11) NOT NULL,
  `id_user` int(11) NOT NULL,
  `id_produk` int(11) NOT NULL,
  `id_varian` int(11) NOT NULL,
  `jumlah` int(11) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `keranjang`
--

INSERT INTO `keranjang` (`id_keranjang`, `id_user`, `id_produk`, `id_varian`, `jumlah`, `created_at`, `updated_at`) VALUES
(43, 3, 12, 38, 1, '2026-12-29 14:47:22', '2026-12-29 14:47:22'),
(44, 3, 19, 65, 1, '2026-12-29 15:05:22', '2026-12-29 15:05:22');

-- --------------------------------------------------------

--
-- Struktur dari tabel `laporan_keuangan_terbit`
--

CREATE TABLE `laporan_keuangan_terbit` (
  `id_laporan` int(11) NOT NULL,
  `id_user_penerbit` int(8) DEFAULT NULL,
  `nama_penerbit` varchar(225) NOT NULL,
  `periode` enum('harian','mingguan','bulanan') NOT NULL,
  `tanggal_mulai` date NOT NULL,
  `tanggal_akhir` date NOT NULL,
  `omzet_terverifikasi` decimal(30,2) NOT NULL,
  `kas_masuk` decimal(30,2) NOT NULL,
  `kas_keluar` decimal(30,2) NOT NULL,
  `arus_kas_bersih` decimal(30,2) NOT NULL,
  `data_snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`data_snapshot`)),
  `tanggal_terbit` datetime NOT NULL DEFAULT current_timestamp()
) ;

--
-- Dumping data untuk tabel `laporan_keuangan_terbit`
--

INSERT INTO `laporan_keuangan_terbit` (`id_laporan`, `id_user_penerbit`, `nama_penerbit`, `periode`, `tanggal_mulai`, `tanggal_akhir`, `omzet_terverifikasi`, `kas_masuk`, `kas_keluar`, `arus_kas_bersih`, `data_snapshot`, `tanggal_terbit`) VALUES
(1, 8, 'keuangan uang', 'mingguan', '2026-12-28', '2027-01-03', 0.00, 2698000.00, 0.00, 2698000.00, '{\"periode\":\"mingguan\",\"tanggal_mulai\":\"2026-12-28\",\"tanggal_akhir\":\"2027-01-03\",\"penjualan\":{\"online\":\"0.00\",\"offline\":\"0.00\",\"total\":\"0.00\",\"jumlah_transaksi\":0},\"penerimaan_penjualan\":{\"online\":\"0.00\",\"offline\":\"0.00\",\"total\":\"0.00\",\"jumlah_pembayaran\":0},\"pendapatan_lain\":\"2698000.00\",\"legacy_pemasukan_dikecualikan\":{\"daftar\":[{\"kategori\":\"laba\",\"jumlah\":\"0.00\"},{\"kategori\":\"penjualan stok barang\",\"jumlah\":\"0.00\"}],\"total\":\"0.00\"},\"pengeluaran\":{\"daftar\":[],\"total\":\"0.00\"},\"refund_selesai\":\"0.00\",\"arus_kas\":{\"total_masuk\":\"2698000.00\",\"total_keluar\":\"0.00\",\"bersih_periode\":\"2698000.00\"},\"laba\":{\"tersedia\":false,\"alasan\":\"Harga pokok atau biaya barang belum tercatat di database.\"}}', '2026-12-29 13:38:38');

-- --------------------------------------------------------

--
-- Struktur dari tabel `mutasi_stok`
--

CREATE TABLE `mutasi_stok` (
  `id_mutasi` int(8) NOT NULL,
  `id_produk` int(8) NOT NULL,
  `id_user` int(8) DEFAULT NULL,
  `tanggal` date NOT NULL,
  `jenis_mutasi` enum('masuk','keluar','penyesuaian') NOT NULL,
  `jumlah` int(11) NOT NULL,
  `keterangan` varchar(200) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `mutasi_stok`
--

INSERT INTO `mutasi_stok` (`id_mutasi`, `id_produk`, `id_user`, `tanggal`, `jenis_mutasi`, `jumlah`, `keterangan`) VALUES
(4, 17, 5, '2026-12-28', 'masuk', 10, '');

-- --------------------------------------------------------

--
-- Struktur dari tabel `notifikasi`
--

CREATE TABLE `notifikasi` (
  `id_notifikasi` int(8) NOT NULL,
  `id_user` int(8) NOT NULL,
  `id_transaksi` int(8) DEFAULT NULL,
  `judul` varchar(150) NOT NULL,
  `pesan` text NOT NULL,
  `tipe` enum('pesanan','pembayaran','pengiriman','promo','sistem') NOT NULL DEFAULT 'sistem',
  `sudah_dibaca` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `notifikasi`
--

INSERT INTO `notifikasi` (`id_notifikasi`, `id_user`, `id_transaksi`, `judul`, `pesan`, `tipe`, `sudah_dibaca`, `created_at`) VALUES
(5, 3, 13, 'Pesanan berhasil dibuat', 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.', 'pesanan', 0, '2026-12-28 17:59:58'),
(6, 3, 13, 'Pembayaran berhasil diverifikasi', 'Pembayaran pesanan kamu telah disetujui. Pesanan akan segera diproses.', 'pembayaran', 0, '2026-12-28 18:02:02'),
(7, 3, 13, 'Pesanan sedang diproses', 'Pesanan kamu sedang disiapkan oleh Admin Online.', 'pengiriman', 0, '2026-12-28 18:02:14'),
(8, 3, 13, 'Pesanan telah dikirim', 'Pesanan kamu telah dikirim. Nomor resi: 1111111323', 'pengiriman', 0, '2026-12-28 18:02:36'),
(9, 3, 13, 'Pesanan telah selesai', 'Pesanan kamu telah selesai. Terima kasih sudah berbelanja!', 'pengiriman', 0, '2026-12-28 18:02:45'),
(10, 3, 15, 'Pesanan berhasil dibuat', 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.', 'pesanan', 0, '2026-12-29 11:22:55'),
(11, 3, 15, 'Pembayaran berhasil diverifikasi', 'Pembayaran pesanan kamu telah disetujui. Pesanan akan segera diproses.', 'pembayaran', 0, '2026-12-29 11:24:34'),
(12, 3, 15, 'Pesanan sedang diproses', 'Pesanan kamu sedang disiapkan oleh Admin Online.', 'pengiriman', 0, '2026-12-29 11:24:46'),
(13, 3, 15, 'Pesanan telah dikirim', 'Pesanan kamu telah dikirim. Nomor resi: 98988989', 'pengiriman', 0, '2026-12-29 11:25:03'),
(14, 3, 15, 'Pesanan telah selesai', 'Pesanan kamu telah selesai. Terima kasih sudah berbelanja!', 'pengiriman', 1, '2026-12-29 11:25:09'),
(15, 9, 16, 'Pesanan berhasil dibuat', 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.', 'pesanan', 1, '2026-12-29 13:02:19'),
(16, 9, 16, 'Pembayaran berhasil diverifikasi', 'Pembayaran pesanan kamu telah disetujui. Pesanan akan segera diproses.', 'pembayaran', 1, '2026-12-29 13:03:57'),
(17, 9, 16, 'Pesanan sedang diproses', 'Pesanan kamu sedang disiapkan oleh Admin Online.', 'pengiriman', 1, '2026-12-29 13:04:15'),
(18, 9, 16, 'Pesanan telah dikirim', 'Pesanan kamu telah dikirim. Nomor resi: 09090909', 'pengiriman', 1, '2026-12-29 13:04:25'),
(19, 9, 16, 'Pesanan telah selesai', 'Pesanan kamu telah selesai. Terima kasih sudah berbelanja!', 'pengiriman', 1, '2026-12-29 13:04:36'),
(20, 9, 17, 'Pesanan berhasil dibuat', 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.', 'pesanan', 0, '2026-12-29 13:30:54'),
(21, 9, 17, 'Pembayaran berhasil diverifikasi', 'Pembayaran pesanan kamu telah disetujui. Pesanan akan segera diproses.', 'pembayaran', 0, '2026-12-29 13:31:38'),
(22, 9, 17, 'Pesanan sedang diproses', 'Pesanan kamu sedang disiapkan oleh Admin Online.', 'pengiriman', 0, '2026-12-29 13:31:51'),
(23, 9, 17, 'Pesanan telah dikirim', 'Pesanan kamu telah dikirim. Nomor resi: 09090909', 'pengiriman', 0, '2026-12-29 13:31:59'),
(24, 9, 17, 'Pesanan telah selesai', 'Pesanan kamu telah selesai. Terima kasih sudah berbelanja!', 'pengiriman', 0, '2026-12-29 13:32:11'),
(25, 3, 18, 'Pesanan berhasil dibuat', 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.', 'pesanan', 0, '2026-12-29 15:25:50'),
(26, 3, 19, 'Pesanan berhasil dibuat', 'Pesanan kamu berhasil dibuat dan sedang menunggu pembayaran.', 'pesanan', 0, '2026-12-29 15:32:45'),
(27, 3, 19, 'Pembayaran berhasil diverifikasi', 'Pembayaran pesanan kamu telah disetujui. Pesanan akan segera diproses.', 'pembayaran', 0, '2026-12-29 21:52:51'),
(28, 3, 19, 'Pesanan sedang diproses', 'Pesanan kamu sedang disiapkan oleh Admin Online.', 'pengiriman', 1, '2026-12-29 21:53:00'),
(29, 3, 19, 'Pesanan telah dikirim', 'Pesanan kamu telah dikirim. Nomor resi: 12345', 'pengiriman', 0, '2026-12-29 21:53:10'),
(30, 3, 19, 'Pesanan telah selesai', 'Pesanan kamu telah selesai. Terima kasih sudah berbelanja!', 'pengiriman', 1, '2026-12-29 21:53:33');

-- --------------------------------------------------------

--
-- Struktur dari tabel `pelanggan`
--

CREATE TABLE `pelanggan` (
  `id_pelanggan` int(8) NOT NULL,
  `id_user` int(8) DEFAULT NULL,
  `nama_pelanggan` varchar(225) NOT NULL,
  `alamat` text DEFAULT NULL,
  `no_telp` varchar(15) DEFAULT NULL,
  `email` varchar(225) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `pelanggan`
--

INSERT INTO `pelanggan` (`id_pelanggan`, `id_user`, `nama_pelanggan`, `alamat`, `no_telp`, `email`) VALUES
(1, 3, 'Pelanggan Tes 1', NULL, '081122334455', 'pelanggantes1@gmail.com'),
(2, 4, 'Pelanggan Testes', NULL, '089988776655', 'pelanggantestes@gmail.com'),
(3, 5, 'staff gudang tes', NULL, '0888888888877', 'gudang1@gmail.com'),
(4, 9, 'dimas kurniawan', NULL, '0847246123', 'dimas@gmail.com');

-- --------------------------------------------------------

--
-- Struktur dari tabel `pemasukan`
--

CREATE TABLE `pemasukan` (
  `id_pemasukan` int(11) NOT NULL,
  `id_user` int(8) DEFAULT NULL,
  `tanggal` date NOT NULL,
  `kategori_pemasukan` enum('laba','penjualan stok barang','pendapatan lain') NOT NULL,
  `keterangan` varchar(200) DEFAULT NULL,
  `jumlah` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `pemasukan`
--

INSERT INTO `pemasukan` (`id_pemasukan`, `id_user`, `tanggal`, `kategori_pemasukan`, `keterangan`, `jumlah`) VALUES
(5, 8, '2026-12-29', 'pendapatan lain', 'Pemasukan hari ini', 2698000.00);

-- --------------------------------------------------------

--
-- Struktur dari tabel `pembayaran`
--

CREATE TABLE `pembayaran` (
  `id_pembayaran` int(11) NOT NULL,
  `id_transaksi` int(8) NOT NULL,
  `metode` enum('tunai','transfer','ewallet','qris') NOT NULL,
  `penyedia_pembayaran` varchar(20) DEFAULT NULL,
  `jumlah_bayar` decimal(15,2) NOT NULL,
  `tanggal_bayar` date DEFAULT NULL,
  `status_pembayaran` enum('lunas','belum lunas','pending') DEFAULT 'pending',
  `bukti_pembayaran` varchar(255) DEFAULT NULL,
  `konfirmasi_pelanggan` tinyint(1) NOT NULL DEFAULT 0,
  `tanggal_konfirmasi` datetime DEFAULT NULL,
  `status_verifikasi` enum('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu',
  `catatan_admin` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `pembayaran`
--

INSERT INTO `pembayaran` (`id_pembayaran`, `id_transaksi`, `metode`, `penyedia_pembayaran`, `jumlah_bayar`, `tanggal_bayar`, `status_pembayaran`, `bukti_pembayaran`, `konfirmasi_pelanggan`, `tanggal_konfirmasi`, `status_verifikasi`, `catatan_admin`) VALUES
(17, 17, 'qris', NULL, 2698000.00, '2026-12-29', 'lunas', NULL, 1, '2026-12-29 13:31:16', 'disetujui', ''),
(18, 18, 'ewallet', NULL, 1764000.00, NULL, 'pending', 'uploads/payment-proofs/bukti_18_b7bcae195ae66c78266ecc20.webp', 1, '2026-12-29 21:52:41', 'menunggu', NULL),
(19, 19, 'ewallet', NULL, 882000.00, '2026-12-29', 'lunas', 'uploads/payment-proofs/bukti_19_dfd8306e9925f2e8366e844e.jpg', 1, '2026-12-29 15:48:51', 'disetujui', ''),
(20, 20, 'transfer', NULL, 882000.00, '2026-12-29', 'lunas', NULL, 1, '2026-12-29 21:59:59', 'disetujui', NULL);

-- --------------------------------------------------------

--
-- Struktur dari tabel `pengajuan_retur`
--

CREATE TABLE `pengajuan_retur` (
  `id_retur` int(11) NOT NULL,
  `id_detail` int(11) NOT NULL,
  `alasan` varchar(255) NOT NULL,
  `keterangan` text DEFAULT NULL,
  `bukti_retur` varchar(255) DEFAULT NULL,
  `status` enum('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu',
  `catatan_admin` text DEFAULT NULL,
  `tanggal_pengajuan` timestamp NULL DEFAULT current_timestamp(),
  `tanggal_diproses` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `pengajuan_retur`
--

INSERT INTO `pengajuan_retur` (`id_retur`, `id_detail`, `alasan`, `keterangan`, `bukti_retur`, `status`, `catatan_admin`, `tanggal_pengajuan`, `tanggal_diproses`) VALUES
(4, 27, 'Ingin mengemballikan pesanan', 'ingin saja', 'uploads/retur/daf886a63541862baaf33443616c437a.jpg', 'disetujui', 'baik akan kami proses', '2026-12-29 14:55:28', '2026-12-29 21:55:46');

-- --------------------------------------------------------

--
-- Struktur dari tabel `pengeluaran`
--

CREATE TABLE `pengeluaran` (
  `id_pengeluaran` int(11) NOT NULL,
  `id_user` int(8) DEFAULT NULL,
  `tanggal` date NOT NULL,
  `kategori_pengeluaran` enum('pembayaran gaji karyawan','pembelian stok barang','biaya operasional') NOT NULL,
  `keterangan` varchar(200) DEFAULT NULL,
  `jumlah` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `pengembalian_dana`
--

CREATE TABLE `pengembalian_dana` (
  `id_pengembalian` int(11) NOT NULL,
  `id_transaksi` int(8) NOT NULL,
  `id_pembayaran` int(11) DEFAULT NULL,
  `id_user` int(8) DEFAULT NULL,
  `jumlah` decimal(15,2) NOT NULL,
  `tanggal` date NOT NULL,
  `status` enum('diproses','selesai','dibatalkan') NOT NULL DEFAULT 'diproses',
  `keterangan` varchar(200) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `produk`
--

CREATE TABLE `produk` (
  `id_produk` int(8) NOT NULL,
  `id_kategori` int(8) DEFAULT NULL,
  `target_gender` enum('men','women','unisex') NOT NULL DEFAULT 'unisex',
  `jenis_olahraga` varchar(50) DEFAULT NULL,
  `is_new` tinyint(1) NOT NULL DEFAULT 0,
  `nama_produk` varchar(225) NOT NULL,
  `harga_jual` decimal(15,2) NOT NULL,
  `promo` decimal(15,2) NOT NULL DEFAULT 0.00,
  `stok` int(11) DEFAULT 0,
  `deskripsi` varchar(225) DEFAULT NULL,
  `gambar` varchar(255) DEFAULT NULL,
  `status` enum('ready','sold') DEFAULT 'ready',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `produk`
--

INSERT INTO `produk` (`id_produk`, `id_kategori`, `target_gender`, `jenis_olahraga`, `is_new`, `nama_produk`, `harga_jual`, `promo`, `stok`, `deskripsi`, `gambar`, `status`, `created_at`) VALUES
(12, 11, 'men', 'soccer', 1, 'Jersey', 1000000.00, 0.00, 20, '', '800dbbef176105592be24ff6b456e148.webp', 'ready', '2026-12-28 16:28:34'),
(13, 13, 'unisex', 'badminton', 1, 'Raket Badminton YONEX Astrox', 1780000.00, 0.00, 9, '', 'a234ec51540882c902c243ac1ad66e0b.webp', 'ready', '2026-12-28 17:09:25'),
(14, 13, 'unisex', 'badminton', 1, 'SHUTTLECOCK KOK BADMINTON', 178000.00, 0.00, 15, '', 'b18e204eb1190097dc31202a0a91effa.webp', 'ready', '2026-12-28 17:11:35'),
(15, 12, 'men', 'running', 1, 'ANTA C202 HP Pro', 1092976.00, 0.00, 29, '', 'a26438508a99ebbc4f169eca891b291a.webp', 'ready', '2026-12-28 17:15:40'),
(16, 12, 'men', 'running', 1, 'Baju Olahraga', 670000.00, 0.00, 18, '', '195600ab703b633dc2b764f397bf994a.webp', 'ready', '2026-12-28 17:19:05'),
(17, 11, 'men', 'soccer', 1, 'ADIDAS', 1500000.00, 0.00, 20, '', '2727b2b118f6966ceea4eb62a3692842.webp', 'ready', '2026-12-28 17:22:04'),
(18, 11, 'men', 'soccer', 1, 'Kaos Kaki Bola', 340000.00, 0.00, 14, '', 'bd8ac49738f1c9af73363c51547b64a2.webp', 'ready', '2026-12-28 17:24:43'),
(19, 7, 'women', 'fitness', 1, '1 Set Fitness', 980000.00, 0.00, 19, '', '86c3a553b9b171d543e5b3bc65d48b9d.webp', 'ready', '2026-12-28 17:26:43'),
(20, 7, 'women', 'fitness', 1, 'Kaos Kaki Yoga', 79000.00, 0.00, 22, '', '37340b5463f97b3bb8a3eb69b08e436f.webp', 'ready', '2026-12-28 17:29:15'),
(21, 7, 'women', 'fitness', 1, 'SIXPACE SEPATU GYM AEROBIK YOGA', 780000.00, 0.00, 17, '', '2624bcc61f42c76e046bcb626500c087.webp', 'ready', '2026-12-28 17:30:49'),
(22, 14, 'unisex', NULL, 1, 'Raket Padel', 1000000.00, 0.00, 5, '', 'b5ca40a9473e8e20c83bb576b46f0aaf.jpg', 'ready', '2026-12-29 13:45:52');

-- --------------------------------------------------------

--
-- Struktur dari tabel `promo`
--

CREATE TABLE `promo` (
  `id_promo` int(11) NOT NULL,
  `nama_promo` varchar(150) NOT NULL,
  `deskripsi_promo` text DEFAULT NULL,
  `target_tipe` enum('semua','produk','kategori') NOT NULL DEFAULT 'semua',
  `target_id` int(11) DEFAULT NULL,
  `diskon` decimal(5,2) NOT NULL,
  `berlaku_untuk` enum('online','offline','keduanya') NOT NULL DEFAULT 'keduanya',
  `tanggal_mulai` date NOT NULL,
  `tanggal_selesai` date NOT NULL,
  `status` enum('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  `id_user` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `promo`
--

INSERT INTO `promo` (`id_promo`, `nama_promo`, `deskripsi_promo`, `target_tipe`, `target_id`, `diskon`, `berlaku_untuk`, `tanggal_mulai`, `tanggal_selesai`, `status`, `id_user`, `created_at`) VALUES
(6, 'Promo Soccer Fest', 'Promo untuk kategori soccer', 'kategori', 11, 10.00, 'keduanya', '2026-12-29', '2026-12-30', 'aktif', 7, '2026-12-29 08:02:53'),
(7, 'Promo Women Set Outfit', NULL, 'produk', 19, 10.00, 'keduanya', '2026-12-29', '2026-12-30', 'aktif', 7, '2026-12-29 08:04:52');

-- --------------------------------------------------------

--
-- Struktur dari tabel `promo_produk`
--

CREATE TABLE `promo_produk` (
  `id_promo` int(11) NOT NULL,
  `id_produk` int(8) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `promo_produk`
--

INSERT INTO `promo_produk` (`id_promo`, `id_produk`) VALUES
(7, 12),
(7, 19);

-- --------------------------------------------------------

--
-- Struktur dari tabel `rekonsiliasi_keuangan`
--

CREATE TABLE `rekonsiliasi_keuangan` (
  `id_rekonsiliasi` int(11) NOT NULL,
  `id_pembayaran` int(11) NOT NULL,
  `id_user` int(8) DEFAULT NULL,
  `nominal_transaksi` decimal(15,2) NOT NULL,
  `nominal_pembayaran` decimal(15,2) NOT NULL DEFAULT 0.00,
  `status_pemeriksaan` enum('sesuai','belum diterima','selisih','bermasalah') NOT NULL,
  `catatan` text DEFAULT NULL,
  `tanggal_pemeriksaan` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `transaksi`
--

CREATE TABLE `transaksi` (
  `id_transaksi` int(8) NOT NULL,
  `kode_transaksi` varchar(30) NOT NULL,
  `id_pelanggan` int(8) DEFAULT NULL,
  `id_alamat` int(10) DEFAULT NULL,
  `id_user_petugas` int(8) DEFAULT NULL,
  `jenis_transaksi` enum('toko','online') NOT NULL,
  `tanggal` date NOT NULL,
  `status_transaksi` enum('belum dibayar','transaksi berhasil','diproses','dikirim','selesai','dibatalkan') DEFAULT 'belum dibayar',
  `total` decimal(15,2) DEFAULT 0.00,
  `nama_penerima` varchar(100) DEFAULT NULL,
  `telepon_penerima` varchar(15) DEFAULT NULL,
  `alamat_pengiriman` text DEFAULT NULL,
  `kota_pengiriman` varchar(100) DEFAULT NULL,
  `provinsi_pengiriman` varchar(100) DEFAULT NULL,
  `kode_pos_pengiriman` varchar(10) DEFAULT NULL,
  `no_resi` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `transaksi`
--

INSERT INTO `transaksi` (`id_transaksi`, `kode_transaksi`, `id_pelanggan`, `id_alamat`, `id_user_petugas`, `jenis_transaksi`, `tanggal`, `status_transaksi`, `total`, `nama_penerima`, `telepon_penerima`, `alamat_pengiriman`, `kota_pengiriman`, `provinsi_pengiriman`, `kode_pos_pengiriman`, `no_resi`) VALUES
(17, 'ORD-20261229073054-57AA', 4, 2, NULL, 'online', '2026-12-29', 'selesai', 2698000.00, 'dimas', '0932131823', 'kopo madesa', 'bandung', 'jabar', '40233', '09090909'),
(18, 'ORD-20261229092550-F540', 1, 1, NULL, 'online', '2026-12-29', 'belum dibayar', 1764000.00, 'Zaki', '08131839232979', 'kopo', 'Bandung', 'Jawa Barat', '40975', NULL),
(19, 'ORD-20261229093245-F107', 1, 1, NULL, 'online', '2026-12-29', 'selesai', 882000.00, 'Zaki', '08131839232979', 'kopo', 'Bandung', 'Jawa Barat', '40975', '12345'),
(20, 'OFF-20261229155959-887', NULL, NULL, 2, 'toko', '2026-12-29', 'transaksi berhasil', 882000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Struktur dari tabel `ulasan_produk`
--

CREATE TABLE `ulasan_produk` (
  `id_ulasan` int(11) NOT NULL,
  `id_detail` int(11) NOT NULL,
  `rating` tinyint(4) NOT NULL,
  `ulasan` text NOT NULL,
  `tanggal_ulasan` datetime DEFAULT current_timestamp()
) ;

--
-- Dumping data untuk tabel `ulasan_produk`
--

INSERT INTO `ulasan_produk` (`id_ulasan`, `id_detail`, `rating`, `ulasan`, `tanggal_ulasan`) VALUES
(2, 13, 5, 'keren banget cuka', '2026-12-28 18:14:28'),
(3, 27, 5, 'ZAMNNN', '2026-12-29 22:05:00');

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id_user` int(8) NOT NULL,
  `nama` varchar(225) NOT NULL,
  `username` varchar(18) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','kasir','Keuangan','staff Gudang','pelanggan','admin online') NOT NULL,
  `email` varchar(225) DEFAULT NULL,
  `no_telp` varchar(15) DEFAULT NULL,
  `status` enum('on','tidak') DEFAULT 'on'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id_user`, `nama`, `username`, `password`, `role`, `email`, `no_telp`, `status`) VALUES
(1, 'Admin Zaki', 'adminzaki', '$2y$10$7RkmZncCJl9.gGFRWEoLDOC6YCLARCnYvmReAt3KWj3ABRP/w.vHa', 'admin', 'adminzaki123@gmail.com', NULL, 'on'),
(2, 'Raka Pratama', 'raka.kasir', '$2y$10$2ogxZzqPP1SBJwTLnEnxWOEfirtyZ9Ob67KGcL7MtaX2plcO8Oc3G', 'kasir', 'raka.kasir@example.com', '081234567890', 'on'),
(3, 'Pelanggan Tes 1', 'pelanggan.tes', '$2y$10$MyoJgV.Tgu7eR.N8DYqbN.xzd1qh10MF.CoXHekqh0rZjOvvD1Bxu', 'pelanggan', 'pelanggantes1@gmail.com', '081122334455', 'on'),
(4, 'Pelanggan Testes', 'pelanggan.testes', '$2y$10$ZFVUOidiREpxKcMlEesA9O4onp8HTmS1TIUz0W8aNBf3.kDY1rC2u', 'pelanggan', 'pelanggantestes@gmail.com', '089988776655', 'on'),
(5, 'staff gudang tes', 'gudang1', '$2y$10$Qjbc3lX.CpsmFmw4PeVv1O5tsRt3xaAM1338LfvUmZRmHRQA4erD6', 'staff Gudang', 'gudang1@gmail.com', '0888888888877', 'on'),
(7, 'Admin Jekiw', 'admin.jekiw', '$2y$10$FUmlDzzef6zjjRGLa9SvE.eNtlz5LhsR18207zk9PwIrVRz.JmaUy', 'admin online', 'adminjekiw@example.com', '081122345678', 'on'),
(8, 'keuangan uang', 'pihak.keuangan', '$2y$10$Y7N5md1wU3W5LdCUfNrnMeG2GMbjxJvlZ6hxCmbAqo6mf399vC3aK', 'Keuangan', 'pihak.keuangan@example.com', '083456688909', 'on'),
(9, 'dimas kurniawan', 'dimas123', '$2y$10$QPX5Rkr6xlJeGDzTZ1Ei5OtiYwyIZzHQu2pYqKr1JGYVNvDa7eYjG', 'pelanggan', 'dimas@gmail.com', '0847246123', 'on');

-- --------------------------------------------------------

--
-- Struktur dari tabel `varian_produk`
--

CREATE TABLE `varian_produk` (
  `id_varian` int(11) NOT NULL,
  `id_produk` int(11) NOT NULL,
  `label_varian` varchar(150) NOT NULL,
  `sku` varchar(100) DEFAULT NULL,
  `stok` int(11) NOT NULL DEFAULT 0,
  `status` enum('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `varian_produk`
--

INSERT INTO `varian_produk` (`id_varian`, `id_produk`, `label_varian`, `sku`, `stok`, `status`, `created_at`) VALUES
(37, 12, 'S', NULL, 1, 'aktif', '2026-12-28 09:28:34'),
(38, 12, 'M', NULL, 6, 'aktif', '2026-12-28 09:28:34'),
(39, 12, 'L', NULL, 8, 'aktif', '2026-12-28 09:28:34'),
(40, 12, 'XL', NULL, 5, 'aktif', '2026-12-28 09:28:34'),
(41, 13, 'Standard', NULL, 9, 'aktif', '2026-12-28 10:09:25'),
(42, 14, 'Standard', NULL, 15, 'aktif', '2026-12-28 10:11:35'),
(43, 15, '39', NULL, 2, 'aktif', '2026-12-28 10:15:40'),
(44, 15, '40', NULL, 4, 'aktif', '2026-12-28 10:15:40'),
(45, 15, '41', NULL, 6, 'aktif', '2026-12-28 10:15:40'),
(46, 15, '42', NULL, 8, 'aktif', '2026-12-28 10:15:40'),
(47, 15, '43', NULL, 3, 'aktif', '2026-12-28 10:15:40'),
(48, 15, '44', NULL, 6, 'aktif', '2026-12-28 10:15:40'),
(49, 16, 'S', NULL, 4, 'aktif', '2026-12-28 10:19:05'),
(50, 16, 'M', NULL, 3, 'aktif', '2026-12-28 10:19:05'),
(51, 16, 'L', NULL, 6, 'aktif', '2026-12-28 10:19:05'),
(52, 16, 'XL', NULL, 5, 'aktif', '2026-12-28 10:19:05'),
(53, 17, '39', NULL, 1, 'aktif', '2026-12-28 10:22:04'),
(54, 17, '40', NULL, 2, 'aktif', '2026-12-28 10:22:04'),
(55, 17, '41', NULL, 2, 'aktif', '2026-12-28 10:22:04'),
(56, 17, '42', NULL, 7, 'aktif', '2026-12-28 10:22:04'),
(57, 17, '43', NULL, 5, 'aktif', '2026-12-28 10:22:04'),
(58, 17, '44', NULL, 3, 'aktif', '2026-12-28 10:22:04'),
(59, 18, 'Black', NULL, 7, 'aktif', '2026-12-28 10:24:43'),
(60, 18, 'White', NULL, 4, 'nonaktif', '2026-12-28 10:24:43'),
(61, 18, 'Blue', NULL, 7, 'aktif', '2026-12-28 10:24:43'),
(62, 18, 'Red', NULL, 6, 'nonaktif', '2026-12-28 10:24:43'),
(63, 18, 'Yellow', NULL, 2, 'nonaktif', '2026-12-28 10:24:43'),
(64, 19, 'Red', NULL, 7, 'aktif', '2026-12-28 10:26:43'),
(65, 19, 'Blue', NULL, 7, 'aktif', '2026-12-28 10:26:43'),
(66, 19, 'B.Green', NULL, 6, 'aktif', '2026-12-28 10:26:43'),
(67, 20, 'White', NULL, 3, 'aktif', '2026-12-28 10:29:15'),
(68, 20, 'Cream', NULL, 4, 'aktif', '2026-12-28 10:29:15'),
(69, 20, 'Black', NULL, 4, 'aktif', '2026-12-28 10:29:15'),
(70, 20, 'Pink', NULL, 4, 'aktif', '2026-12-28 10:29:15'),
(71, 20, 'Gray', NULL, 7, 'aktif', '2026-12-28 10:29:15'),
(72, 21, 'Black', NULL, 8, 'aktif', '2026-12-28 10:30:49'),
(73, 21, 'White', NULL, 9, 'aktif', '2026-12-28 10:30:49'),
(103, 22, 'Standard', NULL, 5, 'aktif', '2026-12-29 06:45:52');

-- --------------------------------------------------------

--
-- Struktur dari tabel `wishlist`
--

CREATE TABLE `wishlist` (
  `id_wishlist` int(11) NOT NULL,
  `id_user` int(11) NOT NULL,
  `id_produk` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `wishlist`
--

INSERT INTO `wishlist` (`id_wishlist`, `id_user`, `id_produk`, `created_at`) VALUES
(5, 3, 19, '2026-12-29 08:48:26'),
(6, 3, 12, '2026-12-29 14:47:24');

--
-- Indeks untuk tabel yang dibuang
--

--
-- Indeks untuk tabel `aduan_pelanggan`
--
ALTER TABLE `aduan_pelanggan`
  ADD PRIMARY KEY (`id_aduan`),
  ADD KEY `fk_aduan_pelanggan` (`id_pelanggan`),
  ADD KEY `fk_aduan_transaksi` (`id_transaksi`),
  ADD KEY `fk_aduan_detail` (`id_detail`);

--
-- Indeks untuk tabel `alamat_pengiriman`
--
ALTER TABLE `alamat_pengiriman`
  ADD PRIMARY KEY (`id_alamat`),
  ADD KEY `id_pelanggan` (`id_pelanggan`);

--
-- Indeks untuk tabel `detail_transaksi`
--
ALTER TABLE `detail_transaksi`
  ADD PRIMARY KEY (`id_detail`),
  ADD KEY `id_transaksi` (`id_transaksi`),
  ADD KEY `id_produk` (`id_produk`),
  ADD KEY `idx_detail_varian` (`id_varian`);

--
-- Indeks untuk tabel `gambar_produk`
--
ALTER TABLE `gambar_produk`
  ADD PRIMARY KEY (`id_gambar`),
  ADD KEY `idx_gambar_produk` (`id_produk`),
  ADD KEY `idx_gambar_produk_varian` (`id_varian`);

--
-- Indeks untuk tabel `kategori`
--
ALTER TABLE `kategori`
  ADD PRIMARY KEY (`id_kategori`);

--
-- Indeks untuk tabel `keranjang`
--
ALTER TABLE `keranjang`
  ADD PRIMARY KEY (`id_keranjang`),
  ADD UNIQUE KEY `unik_keranjang_varian` (`id_user`,`id_varian`),
  ADD KEY `fk_keranjang_produk` (`id_produk`),
  ADD KEY `fk_keranjang_varian` (`id_varian`);

--
-- Indeks untuk tabel `laporan_keuangan_terbit`
--
ALTER TABLE `laporan_keuangan_terbit`
  ADD PRIMARY KEY (`id_laporan`),
  ADD KEY `idx_laporan_terbit_periode` (`tanggal_mulai`,`tanggal_akhir`,`tanggal_terbit`),
  ADD KEY `idx_laporan_terbit_user` (`id_user_penerbit`);

--
-- Indeks untuk tabel `mutasi_stok`
--
ALTER TABLE `mutasi_stok`
  ADD PRIMARY KEY (`id_mutasi`),
  ADD KEY `id_produk` (`id_produk`),
  ADD KEY `id_user` (`id_user`);

--
-- Indeks untuk tabel `notifikasi`
--
ALTER TABLE `notifikasi`
  ADD PRIMARY KEY (`id_notifikasi`),
  ADD KEY `idx_notifikasi_user` (`id_user`),
  ADD KEY `idx_notifikasi_transaksi` (`id_transaksi`),
  ADD KEY `idx_notifikasi_user_dibaca` (`id_user`,`sudah_dibaca`);

--
-- Indeks untuk tabel `pelanggan`
--
ALTER TABLE `pelanggan`
  ADD PRIMARY KEY (`id_pelanggan`),
  ADD KEY `id_user` (`id_user`);

--
-- Indeks untuk tabel `pemasukan`
--
ALTER TABLE `pemasukan`
  ADD PRIMARY KEY (`id_pemasukan`),
  ADD KEY `id_user` (`id_user`);

--
-- Indeks untuk tabel `pembayaran`
--
ALTER TABLE `pembayaran`
  ADD PRIMARY KEY (`id_pembayaran`),
  ADD KEY `id_transaksi` (`id_transaksi`);

--
-- Indeks untuk tabel `pengajuan_retur`
--
ALTER TABLE `pengajuan_retur`
  ADD PRIMARY KEY (`id_retur`),
  ADD KEY `fk_retur_detail` (`id_detail`);

--
-- Indeks untuk tabel `pengeluaran`
--
ALTER TABLE `pengeluaran`
  ADD PRIMARY KEY (`id_pengeluaran`),
  ADD KEY `id_user` (`id_user`);

--
-- Indeks untuk tabel `pengembalian_dana`
--
ALTER TABLE `pengembalian_dana`
  ADD PRIMARY KEY (`id_pengembalian`),
  ADD KEY `idx_pengembalian_transaksi` (`id_transaksi`),
  ADD KEY `idx_pengembalian_pembayaran` (`id_pembayaran`),
  ADD KEY `fk_pengembalian_user` (`id_user`);

--
-- Indeks untuk tabel `produk`
--
ALTER TABLE `produk`
  ADD PRIMARY KEY (`id_produk`),
  ADD KEY `id_kategori` (`id_kategori`);

--
-- Indeks untuk tabel `promo`
--
ALTER TABLE `promo`
  ADD PRIMARY KEY (`id_promo`),
  ADD KEY `fk_promo_user` (`id_user`),
  ADD KEY `idx_promo_periode` (`tanggal_mulai`,`tanggal_selesai`),
  ADD KEY `idx_promo_target` (`target_tipe`,`target_id`);

--
-- Indeks untuk tabel `promo_produk`
--
ALTER TABLE `promo_produk`
  ADD PRIMARY KEY (`id_promo`,`id_produk`),
  ADD KEY `idx_promo_produk_produk` (`id_produk`);

--
-- Indeks untuk tabel `rekonsiliasi_keuangan`
--
ALTER TABLE `rekonsiliasi_keuangan`
  ADD PRIMARY KEY (`id_rekonsiliasi`),
  ADD KEY `idx_rekonsiliasi_pembayaran` (`id_pembayaran`),
  ADD KEY `fk_rekonsiliasi_user` (`id_user`);

--
-- Indeks untuk tabel `transaksi`
--
ALTER TABLE `transaksi`
  ADD PRIMARY KEY (`id_transaksi`),
  ADD UNIQUE KEY `kode_transaksi` (`kode_transaksi`),
  ADD KEY `id_pelanggan` (`id_pelanggan`),
  ADD KEY `id_user_petugas` (`id_user_petugas`);

--
-- Indeks untuk tabel `ulasan_produk`
--
ALTER TABLE `ulasan_produk`
  ADD PRIMARY KEY (`id_ulasan`),
  ADD UNIQUE KEY `id_detail` (`id_detail`),
  ADD KEY `idx_rating` (`rating`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id_user`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `uq_users_email` (`email`);

--
-- Indeks untuk tabel `varian_produk`
--
ALTER TABLE `varian_produk`
  ADD PRIMARY KEY (`id_varian`),
  ADD UNIQUE KEY `unik_produk_varian` (`id_produk`,`label_varian`),
  ADD UNIQUE KEY `unik_sku_varian` (`sku`),
  ADD KEY `idx_varian_produk` (`id_produk`);

--
-- Indeks untuk tabel `wishlist`
--
ALTER TABLE `wishlist`
  ADD PRIMARY KEY (`id_wishlist`),
  ADD UNIQUE KEY `unik_wishlist` (`id_user`,`id_produk`),
  ADD KEY `fk_wishlist_produk` (`id_produk`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `aduan_pelanggan`
--
ALTER TABLE `aduan_pelanggan`
  MODIFY `id_aduan` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT untuk tabel `alamat_pengiriman`
--
ALTER TABLE `alamat_pengiriman`
  MODIFY `id_alamat` int(10) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT untuk tabel `detail_transaksi`
--
ALTER TABLE `detail_transaksi`
  MODIFY `id_detail` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- AUTO_INCREMENT untuk tabel `gambar_produk`
--
ALTER TABLE `gambar_produk`
  MODIFY `id_gambar` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=46;

--
-- AUTO_INCREMENT untuk tabel `kategori`
--
ALTER TABLE `kategori`
  MODIFY `id_kategori` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT untuk tabel `keranjang`
--
ALTER TABLE `keranjang`
  MODIFY `id_keranjang` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=45;

--
-- AUTO_INCREMENT untuk tabel `laporan_keuangan_terbit`
--
ALTER TABLE `laporan_keuangan_terbit`
  MODIFY `id_laporan` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT untuk tabel `mutasi_stok`
--
ALTER TABLE `mutasi_stok`
  MODIFY `id_mutasi` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `notifikasi`
--
ALTER TABLE `notifikasi`
  MODIFY `id_notifikasi` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=31;

--
-- AUTO_INCREMENT untuk tabel `pelanggan`
--
ALTER TABLE `pelanggan`
  MODIFY `id_pelanggan` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `pemasukan`
--
ALTER TABLE `pemasukan`
  MODIFY `id_pemasukan` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT untuk tabel `pembayaran`
--
ALTER TABLE `pembayaran`
  MODIFY `id_pembayaran` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT untuk tabel `pengajuan_retur`
--
ALTER TABLE `pengajuan_retur`
  MODIFY `id_retur` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `pengeluaran`
--
ALTER TABLE `pengeluaran`
  MODIFY `id_pengeluaran` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT untuk tabel `pengembalian_dana`
--
ALTER TABLE `pengembalian_dana`
  MODIFY `id_pengembalian` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT untuk tabel `produk`
--
ALTER TABLE `produk`
  MODIFY `id_produk` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT untuk tabel `promo`
--
ALTER TABLE `promo`
  MODIFY `id_promo` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT untuk tabel `rekonsiliasi_keuangan`
--
ALTER TABLE `rekonsiliasi_keuangan`
  MODIFY `id_rekonsiliasi` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT untuk tabel `transaksi`
--
ALTER TABLE `transaksi`
  MODIFY `id_transaksi` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT untuk tabel `ulasan_produk`
--
ALTER TABLE `ulasan_produk`
  MODIFY `id_ulasan` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id_user` int(8) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT untuk tabel `varian_produk`
--
ALTER TABLE `varian_produk`
  MODIFY `id_varian` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=113;

--
-- AUTO_INCREMENT untuk tabel `wishlist`
--
ALTER TABLE `wishlist`
  MODIFY `id_wishlist` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `aduan_pelanggan`
--
ALTER TABLE `aduan_pelanggan`
  ADD CONSTRAINT `fk_aduan_detail` FOREIGN KEY (`id_detail`) REFERENCES `detail_transaksi` (`id_detail`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_aduan_pelanggan` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan` (`id_pelanggan`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_aduan_transaksi` FOREIGN KEY (`id_transaksi`) REFERENCES `transaksi` (`id_transaksi`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `alamat_pengiriman`
--
ALTER TABLE `alamat_pengiriman`
  ADD CONSTRAINT `alamat_pengiriman_ibfk_1` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan` (`id_pelanggan`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `detail_transaksi`
--
ALTER TABLE `detail_transaksi`
  ADD CONSTRAINT `detail_transaksi_ibfk_1` FOREIGN KEY (`id_transaksi`) REFERENCES `transaksi` (`id_transaksi`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `detail_transaksi_ibfk_2` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_detail_varian` FOREIGN KEY (`id_varian`) REFERENCES `varian_produk` (`id_varian`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `gambar_produk`
--
ALTER TABLE `gambar_produk`
  ADD CONSTRAINT `fk_gambar_produk` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_gambar_produk_varian` FOREIGN KEY (`id_varian`) REFERENCES `varian_produk` (`id_varian`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `keranjang`
--
ALTER TABLE `keranjang`
  ADD CONSTRAINT `fk_keranjang_produk` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_keranjang_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_keranjang_varian` FOREIGN KEY (`id_varian`) REFERENCES `varian_produk` (`id_varian`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `laporan_keuangan_terbit`
--
ALTER TABLE `laporan_keuangan_terbit`
  ADD CONSTRAINT `fk_laporan_terbit_user` FOREIGN KEY (`id_user_penerbit`) REFERENCES `users` (`id_user`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `mutasi_stok`
--
ALTER TABLE `mutasi_stok`
  ADD CONSTRAINT `mutasi_stok_ibfk_1` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON UPDATE CASCADE,
  ADD CONSTRAINT `mutasi_stok_ibfk_2` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pelanggan`
--
ALTER TABLE `pelanggan`
  ADD CONSTRAINT `pelanggan_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pemasukan`
--
ALTER TABLE `pemasukan`
  ADD CONSTRAINT `pemasukan_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pembayaran`
--
ALTER TABLE `pembayaran`
  ADD CONSTRAINT `pembayaran_ibfk_1` FOREIGN KEY (`id_transaksi`) REFERENCES `transaksi` (`id_transaksi`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pengajuan_retur`
--
ALTER TABLE `pengajuan_retur`
  ADD CONSTRAINT `fk_retur_detail` FOREIGN KEY (`id_detail`) REFERENCES `detail_transaksi` (`id_detail`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pengeluaran`
--
ALTER TABLE `pengeluaran`
  ADD CONSTRAINT `pengeluaran_ibfk_1` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pengembalian_dana`
--
ALTER TABLE `pengembalian_dana`
  ADD CONSTRAINT `fk_pengembalian_pembayaran` FOREIGN KEY (`id_pembayaran`) REFERENCES `pembayaran` (`id_pembayaran`),
  ADD CONSTRAINT `fk_pengembalian_transaksi` FOREIGN KEY (`id_transaksi`) REFERENCES `transaksi` (`id_transaksi`),
  ADD CONSTRAINT `fk_pengembalian_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `produk`
--
ALTER TABLE `produk`
  ADD CONSTRAINT `produk_ibfk_1` FOREIGN KEY (`id_kategori`) REFERENCES `kategori` (`id_kategori`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `promo`
--
ALTER TABLE `promo`
  ADD CONSTRAINT `fk_promo_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `promo_produk`
--
ALTER TABLE `promo_produk`
  ADD CONSTRAINT `fk_promo_produk_produk` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_promo_produk_promo` FOREIGN KEY (`id_promo`) REFERENCES `promo` (`id_promo`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `rekonsiliasi_keuangan`
--
ALTER TABLE `rekonsiliasi_keuangan`
  ADD CONSTRAINT `fk_rekonsiliasi_pembayaran` FOREIGN KEY (`id_pembayaran`) REFERENCES `pembayaran` (`id_pembayaran`),
  ADD CONSTRAINT `fk_rekonsiliasi_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `transaksi`
--
ALTER TABLE `transaksi`
  ADD CONSTRAINT `transaksi_ibfk_1` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan` (`id_pelanggan`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `transaksi_ibfk_2` FOREIGN KEY (`id_user_petugas`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `varian_produk`
--
ALTER TABLE `varian_produk`
  ADD CONSTRAINT `fk_varian_produk` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `wishlist`
--
ALTER TABLE `wishlist`
  ADD CONSTRAINT `fk_wishlist_produk` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_wishlist_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
