# 2. Arsitektur & alasan tech stack

## Gambaran besar

```
 Browser (React)                Server (NestJS)                     Database
┌──────────────────┐  HTTP   ┌──────────────────────────────┐  SQL  ┌────────────┐
│ Halaman (pages)  │  JSON   │ Guard → Controller → Service │ ────▶ │ PostgreSQL │
│ TanStack Query   │ ──────▶ │          (cek login/role)    │       │            │
│ lib/api.ts       │ ◀────── │ Prisma Client                │ ◀──── │            │
└──────────────────┘         └──────────────────────────────┘       └────────────┘
  localhost:5173                localhost:3000/api                    port 5432
```

Aplikasi dipisah menjadi dua program:

- **Frontend** hanya mengurus tampilan. Ia tidak pernah menyentuh database langsung.
- **Backend** adalah satu-satunya pintu ke database. Semua aturan (validasi, hak akses, logika bisnis) ada di sini.

Pemisahan ini disebut arsitektur **client–server** dengan **REST API**. Keuntungannya: nanti aplikasi HP pun bisa memakai API yang sama.

## Perjalanan satu request

Contoh: Sales membuka halaman Leads.

1. `LeadsPage` memanggil `useQuery` → `api.get('/leads', {...})` di `frontend/src/lib/api.ts`.
2. `api.ts` mengirim `GET /api/leads`; browser otomatis menyertakan cookie login (`nexcrm_token`).
3. Saat development, Vite meneruskan `/api` ke `localhost:3000` (proxy di `vite.config.ts`).
4. Di NestJS, **RateLimitGuard** membatasi jumlah request, lalu **AuthGuard** memeriksa token dan status user di database. Tidak valid → 401.
5. **RolesGuard** memeriksa role jika endpoint diberi `@Roles(...)`.
6. **ValidationPipe** memeriksa query (`page`, `search`, ...) sesuai `LeadQueryDto`.
7. **LeadsController** menerima request dan memanggil `LeadsService.findAll(user, query)`.
8. **LeadsService** menyusun filter (Sales hanya miliknya), lalu memanggil Prisma.
9. **Prisma** menerjemahkan ke SQL dan mengambil data dari PostgreSQL.
10. Hasil dikirim balik sebagai JSON → TanStack Query menyimpannya di cache → tabel tampil.

## Kenapa tech stack ini?

| Pilihan | Alasan | Alternatif |
| --- | --- | --- |
| **TypeScript** di frontend & backend | Satu bahasa untuk semuanya; kesalahan tipe ketahuan sebelum aplikasi dijalankan | JavaScript biasa |
| **React + Vite** | React paling banyak dipakai di lowongan; Vite sangat cepat saat development | Next.js |
| **Tailwind CSS v4** | Styling langsung di komponen, konsisten lewat design token | CSS Modules |
| **Komponen gaya shadcn/ui + Radix UI** | Kode komponen ada di proyek (bisa diubah), Radix menangani aksesibilitas dialog/menu | MUI, Chakra |
| **TanStack Query** | Mengurus loading, error, cache, dan refresh data otomatis | useEffect + useState manual |
| **React Hook Form + Zod** | Form cepat dan validasi deklaratif | Formik + Yup |
| **NestJS** | Struktur modul/controller/service yang rapi seperti di perusahaan besar | Express polos |
| **Prisma 7** | Query aman tipe, migrasi database otomatis | TypeORM, SQL mentah |
| **PostgreSQL** | Database relasional andal dan gratis | MySQL |
| **JWT di cookie httpOnly** | Login stateless, token tidak bisa dibaca JavaScript | Session di server, token di localStorage |
| **Vitest** | Satu test runner untuk backend dan frontend | Jest |

> Catatan versi: NestJS 12 sudah berbentuk ES Module. Jest belum lancar memuatnya, jadi backend memakai Vitest. Ini contoh nyata keputusan teknis yang muncul saat development.

## Struktur folder backend

```
backend/src/
├── main.ts                 titik awal: prefix /api, CORS, ValidationPipe
├── app.module.ts           merangkai semua modul + guard global
├── prisma/                 PrismaService (koneksi database)
├── common/                 kode bersama
│   ├── decorators/         @Public, @Roles, @CurrentUser
│   ├── guards/             AuthGuard (login), RolesGuard (role)
│   ├── filters/            pengubah error database menjadi pesan rapi
│   ├── dto/                ListQueryDto (search, page, pageSize)
│   └── utils/              access.ts (aturan hak akses), money.ts
├── auth/                   login & /me
├── users/                  kelola pengguna
├── leads/                  lead + pipeline
├── customers/              pelanggan
├── activities/             riwayat komunikasi
├── transactions/           invoice
├── dashboard/              ringkasan dashboard
├── reports/                laporan penjualan & ekspor CSV
└── config/                 validasi .env
```

Setiap modul fitur punya pola yang sama:

- `*.controller.ts` → menerima HTTP request (routing)
- `*.service.ts` → logika bisnis & query database
- `dto/*.dto.ts` → bentuk dan aturan validasi input
- `*.module.ts` → mendaftarkan controller dan service

## Struktur folder frontend

```
frontend/src/
├── main.tsx                titik awal: QueryClient, Router, AuthProvider
├── App.tsx                 daftar halaman (routes)
├── index.css               Tailwind + design token (warna terang/gelap)
├── lib/                    api.ts, types.ts, constants.ts, format.ts, utils.ts
├── context/                auth.tsx (user login), theme.tsx (mode gelap)
├── hooks/                  use-debounce, use-user-options
├── components/
│   ├── ui/                 Button, Input, Card, Dialog, Table, ...
│   ├── layout/             AppLayout (sidebar + topbar)
│   └── common.tsx          PageHeader, Pagination, EmptyState, ...
└── features/               satu folder per fitur (halaman + form)
```

## Deploy (demo online)

```
Pengunjung ──► nexcrm-elangabdwl12.vercel.app   (frontend, Vercel)
                   │  /api/*  (rewrite, jadi cookie tetap satu situs)
                   ▼
               nexcrm-api-plum.vercel.app        (backend NestJS sebagai serverless function, Vercel)
                   │
                   ▼
               PostgreSQL di Neon (Singapura)
```

- **Frontend**: hasil `vite build` disajikan Vercel. `frontend/vercel.json` meneruskan `/api/*` ke backend dan mengarahkan halaman lain ke `index.html` (SPA).
- **Backend**: `src/app.factory.ts` berisi semua pengaturan aplikasi dan dipakai dua kali: `main.ts` (server biasa di laptop) dan `serverless.ts` (handler untuk Vercel, aplikasi dibuat sekali lalu dipakai ulang). `api/index.js` hanya meneruskan ke `dist/serverless.js`. Saat build, Vercel menjalankan migrasi dan seed (hanya jika database kosong).
- **ESM**: NestJS 12 hanya tersedia sebagai modul ESM, jadi backend memakai `"type": "module"` dan import relatif berakhiran `.js`.
- **Mode demo**: `DEMO_MODE=true` mengunci ganti password, profil, dan kelola pengguna. Vercel Cron me-reset data demo setiap 03.00 WIB.

Lanjut ke [3. Database](03-database.md).
