# NexCRM

> 🇬🇧 English version: [README.md](README.md)

CRM (Customer Relationship Management) untuk tim penjualan: kelola **lead** (prospek), **pipeline** penjualan dalam papan kanban, **pelanggan**, **riwayat komunikasi**, **transaksi/invoice**, dan **dashboard** laporan penjualan. Dibangun dengan desain Modern SaaS, mode gelap, dan tampilan responsif.

> Proyek portfolio pertama dari roadmap *AI-Assisted Full-Stack Developer*.

## 🚀 Demo online

**https://nexcrm-elangabdwl12.vercel.app**

Login dengan salah satu akun demo (password: `password123`), atau klik tombol akun demo di halaman login:

| Role | Email |
| --- | --- |
| Admin | `admin@nexcrm.id` |
| Manajer | `manajer@nexcrm.id` |
| Sales | `andi@nexcrm.id` |

Catatan demo: silakan tambah atau ubah data; semua data demo **di-reset otomatis setiap hari pukul 03.00 WIB** (Vercel Cron). Ganti password, ubah profil, dan kelola pengguna dikunci agar akun demo tetap bisa dipakai semua pengunjung. Hosting: frontend & backend di **Vercel** (serverless), database **PostgreSQL di Neon**.

## Tampilan

| Dashboard | Pipeline kanban |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Pipeline](docs/screenshots/pipeline.jpg) |
| **Laporan penjualan** | **Profil & ganti password** |
| ![Laporan](docs/screenshots/reports.jpg) | ![Profil](docs/screenshots/profile.jpg) |
| **Dashboard (mode gelap)** | **Leads (mode gelap)** |
| ![Dashboard gelap](docs/screenshots/dashboard-dark.jpg) | ![Leads](docs/screenshots/leads-dark.jpg) |
| **Login** | **Tampilan HP** |
| ![Login](docs/screenshots/login.jpg) | <img src="docs/screenshots/mobile-dashboard.jpg" alt="Dashboard di HP" width="260" /> |

## Fitur

| Fitur | Keterangan |
| --- | --- |
| Login & hak akses | JWT, 3 role: **Admin** (kelola pengguna), **Manajer** (lihat semua data & laporan), **Sales** (hanya data miliknya) |
| Dashboard | Pendapatan bulan ini, lead baru, tingkat konversi, nilai pipeline, grafik 6 bulan, peringkat sales, tagihan tertunda |
| Leads | Daftar dengan pencarian, filter tahap & pemilik, paginasi, tambah/ubah/hapus |
| Pipeline | Papan kanban 6 tahap (Baru → Dihubungi → Penawaran → Negosiasi → Deal / Gagal), drag & drop |
| Konversi otomatis | Lead yang dipindah ke **Deal** otomatis menjadi pelanggan |
| Pelanggan | Daftar + detail (info, riwayat lead, transaksi, riwayat komunikasi) |
| Aktivitas | Catat telepon, email, meeting, catatan; tampil sebagai timeline |
| Transaksi | Invoice bernomor otomatis, status Menunggu/Lunas/Jatuh tempo (otomatis) |
| Laporan penjualan | Filter periode (bulan ini, bulan lalu, 3 bulan, tahun ini, atau tanggal bebas) dan per sales; tren pendapatan, performa tiap sales, sumber lead, pelanggan teratas; ekspor CSV untuk Excel |
| Pengguna | Admin menambah pengguna, mengubah role, menonaktifkan akun |
| Riwayat (audit log) | Catatan otomatis siapa membuat/mengubah/menghapus data apa dan kapan, termasuk login dan login gagal; halaman Riwayat (Admin & Manajer) dengan filter, plus panel riwayat di detail lead & pelanggan. Tidak bisa diubah/dihapus |
| Profil | Ubah nama dan ganti password (sesi di perangkat lain otomatis keluar) |
| Keamanan | Token di cookie httpOnly, batas 5x percobaan login per menit, header keamanan (helmet), validasi konfigurasi .env |
| UI | Sidebar + topbar (pencarian, notifikasi tagihan, profil), mode gelap, responsif desktop/tablet/HP |

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, komponen gaya shadcn/ui (Radix UI), TanStack Query, React Hook Form + Zod, Recharts, React Router
- **Animasi & desain:** GSAP (angka berjalan, intro login), Motion (transisi halaman, stagger kartu, menu aktif), Lenis (smooth scroll), font Plus Jakarta Sans, palet #1f2937 / #a3e635 / #f3f4f6
- **Backend:** NestJS 12 (TypeScript), Prisma 7 ORM, JWT, bcrypt, class-validator
- **Database:** PostgreSQL
- **Testing:** Vitest (backend & frontend), Testing Library, Playwright (end-to-end)

Alasan pemilihan: lihat [docs/02-arsitektur.md](docs/02-arsitektur.md).

## Menjalankan di laptop

Prasyarat: Node.js 24, PostgreSQL 15+.

```bash
# 1. Backend
cd backend
npm install
copy .env.example .env      # isi password PostgreSQL di DATABASE_URL dan JWT_SECRET acak
npx prisma migrate dev      # membuat database & tabel
npm run db:seed             # mengisi data contoh
npm run start:dev           # API di http://localhost:3000/api

# 2. Frontend (terminal baru)
cd frontend
npm install
npm run dev                 # buka http://localhost:5173
```

### Akun demo

Semua akun memakai password `password123`.

| Role | Email |
| --- | --- |
| Admin | admin@nexcrm.id |
| Manajer | manajer@nexcrm.id |
| Sales | andi@nexcrm.id, sari@nexcrm.id, dian@nexcrm.id |

## Testing

```bash
cd backend && npm test     # 38 test: login, ganti password, hak akses, mode demo, rate limit, reset demo, dashboard, laporan & CSV, audit log, validasi .env
cd frontend && npm test    # 22 test: format, validasi login & password, payload form, pilihan periode laporan, teks riwayat
cd e2e && npm install && npm test   # 16 test end-to-end di browser sungguhan (Playwright)
```

**Test end-to-end** menyalakan backend dan frontend versi test, lalu membuka browser dan memakai aplikasi seperti pengguna:
login per role, tambah/cari/ubah/hapus lead, memindahkan lead ke Deal hingga otomatis menjadi pelanggan, membuat transaksi
dan menandainya lunas, laporan dan ekspor CSV, hak akses Sales vs Manajer, serta perubahan yang tercatat di Riwayat. Test memakai database terpisah
`nexcrm_e2e` (dibuat dan diisi ulang otomatis), jadi data utama tidak tersentuh. Di Windows test memakai Microsoft Edge;
di sistem lain jalankan `npx playwright install chromium` sekali.

## Struktur folder

```
NexCRM/
├── backend/          REST API (NestJS + Prisma)
│   ├── prisma/       skema database, migrasi, data contoh
│   └── src/          modul: auth, users, leads, customers, activities, transactions, dashboard
├── frontend/         Aplikasi web (React + Vite)
│   └── src/          components (UI), features (halaman), lib (API, format), context (auth)
├── e2e/              Test end-to-end (Playwright)
└── docs/             Penjelasan kode untuk belajar (Bahasa Indonesia)
```

## Dokumentasi belajar

1. [Gambaran umum & cara kerja aplikasi](docs/01-gambaran-umum.md)
2. [Arsitektur & alasan tech stack](docs/02-arsitektur.md)
3. [Database & Prisma](docs/03-database.md)
4. [Backend NestJS, file per file](docs/04-backend.md)
5. [Frontend React, file per file](docs/05-frontend.md)
6. [Alur fitur dari klik sampai database](docs/06-alur-fitur.md)
7. [Testing & keamanan](docs/07-testing-keamanan.md)
8. [Glosarium & latihan](docs/08-glosarium-latihan.md)
9. [Laporan review kode (English)](docs/09-code-review.md)
10. [Pemahaman teknis & latihan wawancara](docs/10-pemahaman-teknis.md)

## Cara proyek ini dibuat

NexCRM saya bangun dengan pendekatan **AI-assisted development**: saya memakai Claude (AI dari Anthropic) sebagai partner coding, sementara keputusan dan arah proyek tetap di tangan saya.

**Peran saya**
- Menentukan masalah, target pengguna, dan daftar fitur (lead, pipeline, pelanggan, transaksi, laporan, hak akses per role).
- Memilih tech stack dan standar desain (Modern SaaS, responsif, mode gelap).
- Meninjau hasil di setiap tahap, mencoba aplikasinya, dan meminta perbaikan bila ada yang kurang, misalnya menambah halaman laporan, profil, dan keamanan setelah versi pertama.
- Mempelajari kode dan alur sistemnya lewat dokumentasi di folder [`docs/`](docs/).

**Peran AI**
- Membantu merancang arsitektur, menulis kode backend dan frontend, membuat test, dan menyusun dokumentasi.
- Commit yang dibantu AI ditandai dengan `Co-Authored-By: Claude`.

**Yang saya pelajari**
- Alur autentikasi JWT dengan cookie httpOnly dan pembatasan akses per role.
- Desain database relasional dengan Prisma dan PostgreSQL.
- Struktur modular NestJS (controller, service, guard) dan pengelolaan data di React dengan TanStack Query.
- Pentingnya validasi input, rate limiting, dan pengujian otomatis.

## Endpoint API

Semua endpoint diawali `/api` dan wajib login (cookie `nexcrm_token` dari browser, atau header `Authorization: Bearer <token>`) kecuali login, logout, dan health.

| Method | Endpoint | Akses |
| --- | --- | --- |
| POST | `/auth/login` | publik |
| POST | `/auth/logout` | publik |
| GET | `/auth/me` | semua |
| PATCH | `/auth/profile`, `/auth/password` | semua (akun sendiri) |
| GET | `/reports/sales`, `/reports/sales/export` | semua (Sales: data sendiri) |
| GET | `/dashboard/summary` | semua (Sales: data sendiri) |
| GET/POST | `/leads` | semua |
| GET | `/leads/board` | semua |
| GET/PATCH/DELETE | `/leads/:id` | pemilik, Manajer, Admin |
| PATCH | `/leads/:id/stage` | pemilik, Manajer, Admin |
| GET/POST | `/customers`, GET/PATCH/DELETE `/customers/:id` | idem |
| GET/POST | `/activities`, DELETE `/activities/:id` | idem |
| GET/POST | `/transactions`, PATCH/DELETE `/transactions/:id` | idem |
| GET | `/users` | Admin, Manajer |
| GET | `/users/options` | semua |
| POST, PATCH | `/users`, `/users/:id` | Admin |
| GET | `/audit-logs` (filter `entityType`, `action`, `actorId`, `search`) | Admin, Manajer |
| GET | `/audit-logs/LEAD/:id`, `/audit-logs/CUSTOMER/:id` | pemilik data, Manajer, Admin |

## Lisensi

[MIT](LICENSE): bebas dipakai dan diubah, dengan tetap mencantumkan hak cipta.
