# 7. Testing & keamanan

## Test yang ada

| Lokasi | Yang dites | Jumlah |
| --- | --- | --- |
| `backend/src/auth/auth.service.spec.ts` | Login berhasil, password salah, email tidak terdaftar, user nonaktif | 4 |
| `backend/src/common/utils/access.spec.ts` | Aturan hak akses Admin/Manajer/Sales | 3 |
| `backend/src/dashboard/dashboard.utils.spec.ts` | Persentase perubahan, konversi, pengelompokan bulan | 4 |
| `frontend/src/lib/format.test.ts` | Format Rupiah, tanggal, waktu relatif, inisial | 5 |
| `frontend/src/features/auth/login-page.test.tsx` | Validasi form login, tombol akun demo | 2 |

Jalankan dengan `npm test` di masing-masing folder.

**Unit test** menguji satu bagian kecil secara terpisah. Di `auth.service.spec.ts`, database diganti **mock** (`vi.fn()`), jadi test cepat dan tidak butuh PostgreSQL.

**Component test** (Testing Library) merender komponen dan berinteraksi seperti pengguna: klik tombol, lalu cek teks yang muncul.

### Pengujian manual yang sudah dilakukan

- Semua endpoint dicoba dengan `curl`: tanpa token → 401, Sales membuka `/users` → 403, Sales membuka lead sales lain → 403, input asing (`"hack": 1`) → 400.
- Memindahkan lead ke Deal membuat pelanggan baru secara otomatis.
- Tampilan dicek di desktop, HP (375 px), dan mode gelap.

## Langkah keamanan

| Ancaman | Penanganan | File |
| --- | --- | --- |
| Password bocor dari database | Disimpan sebagai hash bcrypt, tidak pernah dikirim ke frontend | `users.service.ts` (`publicFields`) |
| Menebak email terdaftar | Pesan login gagal selalu sama | `auth.service.ts` |
| Akses tanpa login | Guard global, semua endpoint wajib token kecuali `@Public()` | `app.module.ts` |
| Sales melihat data orang lain | Filter `ownerId` + `assertOwner` di setiap service | `common/utils/access.ts` |
| Menaikkan role lewat request | `forbidNonWhitelisted` menolak field asing; hanya Admin yang boleh `PATCH /users` | `main.ts`, `users.controller.ts` |
| Admin mengunci diri sendiri | Tidak bisa menonaktifkan atau mengubah role akun sendiri | `users.service.ts` |
| SQL injection | Prisma memakai query berparameter | semua service |
| Bocornya detail error database | Diubah menjadi pesan umum oleh exception filter | `prisma-exception.filter.ts` |
| Rahasia ikut ke GitHub | `.env` ada di `.gitignore`, contoh di `.env.example` | `.gitignore` |
| Situs lain memanggil API | CORS hanya untuk alamat frontend | `main.ts` |

## Yang bisa ditingkatkan (bahan belajar berikutnya)

- **Rate limiting** login (misal `@nestjs/throttler`) untuk mencegah tebak password berulang.
- **Refresh token** dan menyimpan token di cookie `httpOnly` (localStorage bisa dibaca skrip jika ada celah XSS).
- **Helmet** untuk header keamanan HTTP.
- **Test end-to-end** dengan database khusus test (Supertest atau Playwright).
- **Code splitting** halaman dengan `React.lazy` agar file JavaScript awal lebih kecil.

Lanjut ke [8. Glosarium & latihan](08-glosarium-latihan.md).
