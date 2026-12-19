# 3. Database & Prisma

File utama: `backend/prisma/schema.prisma`.

## Relasi antar tabel

```
User ─┬─< Lead >──── Customer ─┬─< Transaction
      ├─< Customer             ├─< Activity
      └─< Activity >── Lead ───┘
```

Dibaca: "satu User punya banyak (`─<`) Lead". Contoh:

- `Lead.ownerId` → sales pemilik lead.
- `Lead.customerId` → terisi saat lead menjadi Deal (pelanggan).
- `Activity` bisa terkait ke `leadId`, `customerId`, atau keduanya.
- `Transaction.customerId` → tagihan selalu milik satu pelanggan.

## Membaca satu model

```prisma
model Lead {
  id      String    @id @default(uuid())          // primary key, dibuat otomatis
  value   Decimal   @default(0) @db.Decimal(15, 0) // uang: Decimal, bukan Float
  stage   LeadStage @default(NEW)                  // hanya boleh nilai dari enum
  ownerId String
  owner   User      @relation(fields: [ownerId], references: [id]) // foreign key
  @@index([ownerId])                               // index agar filter per sales cepat
}
```

Poin penting:

- **`@id @default(uuid())`**: ID acak, bukan angka berurutan, sehingga orang tidak bisa menebak ID data lain.
- **`Decimal` untuk uang**: tipe `Float` bisa menghasilkan 0,1 + 0,2 = 0,30000000000000004. Untuk uang itu tidak boleh. Karena JSON tidak mengenal Decimal, backend mengubahnya ke number lewat `toNumber()` di `common/utils/money.ts`.
- **`enum`**: membatasi nilai, misalnya tahap lead hanya NEW, CONTACTED, PROPOSAL, NEGOTIATION, WON, LOST.
- **`onDelete: Cascade`**: jika pelanggan dihapus, transaksi dan aktivitasnya ikut terhapus. `SetNull` pada `Lead.customer` berarti lead tetap ada tetapi tautannya dikosongkan.
- **`@@index`**: mempercepat query `WHERE ownerId = ...` yang sangat sering dipakai.

## Kolom keamanan di `User`

`passwordChangedAt` diisi saat password diganti. Token login yang dibuat sebelum waktu itu otomatis ditolak oleh AuthGuard, sehingga sesi di perangkat lain ikut keluar.

## Tabel `AuditLog` (riwayat)

Mencatat setiap perubahan penting: `action` (CREATE, UPDATE, DELETE, LOGIN, LOGIN_FAILED), `entityType` (LEAD, CUSTOMER, TRANSACTION, ACTIVITY, USER), `entityId`, `changes` (JSON berisi `[{ field, from, to }]`), pelaku, dan waktu. IP pengunjung sengaja **tidak** disimpan (privasi: di demo semua orang memakai akun yang sama dan bisa membuka Riwayat).

Dua keputusan desain yang penting:

- `entityId` **bukan relasi** (tidak ada foreign key). Jika lead dihapus, catatannya tetap ada, karena justru penghapusan itulah yang ingin kita lacak.
- `entityLabel` dan `actorName` disimpan sebagai **salinan** (snapshot). Nama di log tetap sesuai keadaan saat kejadian, walaupun datanya kemudian diganti atau dihapus.

## Migrasi

Migrasi = riwayat perubahan struktur database dalam bentuk file SQL (`prisma/migrations/`).

```bash
npx prisma migrate dev --name tambah_kolom_x   # setelah mengubah schema.prisma
```

Prisma membandingkan skema dengan database, membuat file SQL, menjalankannya, lalu membuat ulang Prisma Client. File migrasi ikut di-commit ke Git supaya database di komputer lain (atau server) bisa disamakan dengan `npx prisma migrate deploy`.

## Prisma 7: konfigurasi & client

- `prisma.config.ts` berisi lokasi skema, folder migrasi, perintah seed, dan `DATABASE_URL` (dibaca dari `.env`).
- Prisma Client dibuat ke `src/generated/prisma` (tidak di-commit, dibuat ulang otomatis lewat `npm install` → `postinstall`).
- Koneksi memakai **driver adapter** `@prisma/adapter-pg` (library `pg`). Lihat `src/prisma/prisma.service.ts`.

## Data contoh (seed)

`prisma/seed.ts` menghapus semua data lalu membuat 5 pengguna, 30 lead di semua tahap, pelanggan, transaksi 6 bulan terakhir, dan aktivitas. Angka acaknya memakai *seed* tetap sehingga hasilnya selalu sama. Jalankan `npm run db:seed` kapan saja untuk mengembalikan data demo.

## Alat bantu

```bash
npm run db:studio    # membuka Prisma Studio: lihat & edit isi tabel di browser
```

Lanjut ke [4. Backend](04-backend.md).
