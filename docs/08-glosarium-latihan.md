# 8. Glosarium & latihan

## Glosarium

| Istilah | Arti singkat |
| --- | --- |
| API | Pintu yang dipakai program lain untuk meminta atau mengirim data |
| REST | Gaya API berbasis URL + method HTTP (GET ambil, POST buat, PATCH ubah, DELETE hapus) |
| Endpoint | Satu alamat API, misal `GET /api/leads` |
| JSON | Format teks untuk bertukar data: `{ "name": "Budi" }` |
| JWT | Token login bertanda tangan; server bisa memastikan token asli tanpa menyimpan sesi |
| Hash (bcrypt) | Pengubahan satu arah; password asli tidak bisa dikembalikan dari hash |
| ORM | Penerjemah antara kode (objek) dan tabel database (Prisma) |
| Migration | File riwayat perubahan struktur database |
| DTO | Kelas yang mendefinisikan bentuk dan aturan input |
| Guard | Pemeriksa sebelum request masuk controller |
| Dependency Injection | Framework yang membuatkan dan memberikan objek yang dibutuhkan class |
| Cache | Salinan data yang disimpan agar tidak perlu diambil ulang |
| Optimistic update | Mengubah tampilan sebelum server menjawab, dibatalkan jika gagal |
| Debounce | Menunda aksi sampai pengguna berhenti mengetik |
| CORS | Aturan browser tentang situs mana yang boleh memanggil API |
| Environment variable | Pengaturan rahasia/berbeda per komputer, disimpan di `.env` |

## Latihan (urut dari mudah)

1. **Ubah label**: ganti label tahap "Deal" menjadi "Menang" di `frontend/src/lib/constants.ts`. Perhatikan semua halaman ikut berubah.
2. **Sumber lead baru**: tambahkan "TikTok" ke `LEAD_SOURCES`.
3. **Kolom baru**: tambahkan kolom `website` (opsional) ke tabel `Customer`:
   - ubah `schema.prisma`, jalankan `npx prisma migrate dev --name customer_website`,
   - tambahkan ke `CreateCustomerDto` dan `UpdateCustomerDto`,
   - tambahkan input di `customer-form-dialog.tsx` dan tampilkan di halaman detail.
4. **Filter tanggal**: tambahkan filter "dibuat bulan ini" di halaman Leads (backend: `createdAt: { gte: ... }`).
5. **Test baru**: tulis test untuk `formatDate` di `format.test.ts`, lalu test untuk `assertOwner` dengan role ADMIN.
6. **Fitur**: tambahkan endpoint `GET /api/dashboard/export` yang mengembalikan CSV daftar transaksi lunas bulan ini.

Tips: setelah mengubah kode, jalankan `npm test` dan `npx tsc --noEmit` (backend) atau `npx tsc` (frontend) untuk memastikan tidak ada yang rusak.
