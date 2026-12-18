# 1. Gambaran umum NexCRM

## Masalah yang diselesaikan

Di banyak perusahaan kecil-menengah, data pelanggan tercecer di Excel, WhatsApp, dan catatan pribadi sales. Akibatnya:

- prospek lupa di-follow-up,
- riwayat komunikasi hilang saat sales pindah,
- manajer tidak tahu kondisi penjualan tanpa bertanya satu per satu.

NexCRM menjadi "buku induk" tim penjualan: semua data dan riwayat ada di satu tempat, dan angka penjualan langsung terlihat di dashboard.

## Istilah penting

| Istilah | Arti | Di kode |
| --- | --- | --- |
| Lead | Calon pembeli yang sedang diprospek | tabel `Lead` |
| Pipeline | Urutan tahap penjualan, dari Baru sampai Deal/Gagal | kolom `Lead.stage` |
| Pelanggan | Lead yang sudah deal | tabel `Customer` |
| Aktivitas | Telepon, email, meeting, atau catatan dengan klien | tabel `Activity` |
| Transaksi | Tagihan (invoice) ke pelanggan | tabel `Transaction` |

## Siklus data (contoh cerita)

1. Sales **Andi** mendapat kontak **Budi** dari PT Nusantara Digital. Andi menambahkannya di menu **Leads** (tahap *Baru*).
2. Andi menelepon Budi, lalu mencatatnya di **Riwayat komunikasi** (aktivitas *Telepon*).
3. Di menu **Pipeline**, Andi menggeser kartu Budi ke *Dihubungi*, lalu *Penawaran*, lalu *Negosiasi*.
4. Budi setuju membeli. Andi menggeser kartunya ke **Deal**. Sistem otomatis membuat data **Pelanggan** untuk Budi.
5. Andi membuat **Transaksi** (invoice) Rp 50 jt dengan jatuh tempo 14 hari.
6. Saat Budi membayar, invoice ditandai **Lunas**. Jika lewat jatuh tempo, status otomatis menjadi **Jatuh tempo** dan muncul di notifikasi.
7. Manajer **Rahmat** membuka **Dashboard**: pendapatan bulan ini naik, konversi lead terlihat, dan Andi masuk peringkat sales.

## Hak akses (role)

| Role | Boleh |
| --- | --- |
| **Admin** | Semua data, plus menambah pengguna, mengubah role, menonaktifkan akun |
| **Manajer** | Semua data dan laporan seluruh tim, melihat daftar pengguna |
| **Sales** | Hanya lead, pelanggan, aktivitas, dan transaksi **miliknya sendiri** |

Aturan ini dijaga di **backend** (bukan hanya disembunyikan di tampilan), karena tampilan bisa diakali. Lihat `backend/src/common/utils/access.ts`.

## Cara menjalankan

Lihat bagian *Menjalankan di laptop* di [README](../README.md). Ringkasnya, butuh dua terminal: satu untuk backend (`npm run start:dev` di folder `backend`), satu untuk frontend (`npm run dev` di folder `frontend`).

Lanjut ke [2. Arsitektur](02-arsitektur.md).
