/**
 * Seed = mengisi database dengan data contoh agar aplikasi langsung bisa dicoba.
 * Jalankan: npm run db:seed
 * PERINGATAN: script ini MENGHAPUS semua data lama terlebih dahulu.
 */
import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  ActivityType,
  LeadStage,
  PrismaClient,
  Role,
  TransactionStatus,
} from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// Generator angka acak dengan "seed" tetap, supaya data contoh selalu sama.
let state = 42;
const rand = () => ((state = (state * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const companies = [
  'PT Nusantara Digital', 'CV Sinar Jaya', 'PT Mitra Logistik', 'PT Andalas Retail', 'Klinik Sehat Prima',
  'PT Borneo Agro', 'Toko Makmur Abadi', 'PT Karya Teknik', 'Hotel Cendana', 'PT Samudra Ekspor',
  'Sekolah Cerdas Bangsa', 'PT Garuda Properti', 'CV Kopi Lereng', 'PT Delta Farmasi', 'Bengkel Maju Motor',
  'PT Arunika Media', 'Resto Rasa Kita', 'PT Pelita Finance', 'CV Batik Lestari', 'PT Rinjani Tour',
  'PT Cakra Energi', 'Apotek Sentosa', 'PT Laras Konstruksi', 'CV Bumi Tani', 'PT Sinergi Edukasi',
  'PT Mega Kemasan', 'Butik Ayu', 'PT Tirta Mandiri', 'PT Lintas Data', 'CV Mebel Jati',
];
const people = [
  'Budi Santoso', 'Rina Wulandari', 'Agus Setiawan', 'Dewi Lestari', 'Hendra Gunawan', 'Siti Rahma',
  'Fajar Nugroho', 'Maya Putri', 'Yusuf Hakim', 'Indah Permata', 'Rizky Pratama', 'Lina Marlina',
  'Bayu Saputra', 'Wulan Sari', 'Dimas Aditya', 'Nadia Safitri', 'Eko Prasetyo', 'Ratna Dewi',
  'Arif Rahman', 'Tika Amelia', 'Gilang Ramadhan', 'Sri Handayani', 'Joko Susilo', 'Putri Ayu',
  'Teguh Wibowo', 'Fitri Anggraini', 'Irfan Maulana', 'Citra Kirana', 'Hadi Kusuma', 'Mega Utami',
];
const sources = ['Website', 'Referral', 'Pameran', 'Instagram', 'Cold call', 'LinkedIn'];

async function main() {
  // Di server demo, seed dijalankan setiap deploy. SEED_IF_EMPTY=true mencegah data
  // yang sudah ada terhapus: seed hanya berjalan jika database masih kosong.
  if (process.env.SEED_IF_EMPTY === 'true' && (await prisma.user.count()) > 0) {
    console.log('Database sudah berisi data, seed dilewati.');
    return;
  }
  console.log('Menghapus data lama...');
  await prisma.activity.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();

  console.log('Membuat pengguna...');
  // Semua akun demo memakai password yang sama: password123
  const passwordHash = await bcrypt.hash('password123', 10);
  const mk = (name: string, email: string, role: Role) =>
    prisma.user.create({ data: { name, email, role, passwordHash } });

  await mk('Admin NexCRM', 'admin@nexcrm.id', Role.ADMIN);
  await mk('Rahmat Hidayat', 'manajer@nexcrm.id', Role.MANAGER);
  const sales = [
    await mk('Andi Pratama', 'andi@nexcrm.id', Role.SALES),
    await mk('Sari Wijaya', 'sari@nexcrm.id', Role.SALES),
    await mk('Dian Kusuma', 'dian@nexcrm.id', Role.SALES),
  ];

  console.log('Membuat lead, pelanggan, transaksi, dan aktivitas...');
  const stagesPlan: LeadStage[] = [
    ...Array(6).fill(LeadStage.NEW),
    ...Array(5).fill(LeadStage.CONTACTED),
    ...Array(4).fill(LeadStage.PROPOSAL),
    ...Array(3).fill(LeadStage.NEGOTIATION),
    ...Array(9).fill(LeadStage.WON),
    ...Array(3).fill(LeadStage.LOST),
  ];

  for (let i = 0; i < stagesPlan.length; i++) {
    const stage = stagesPlan[i];
    const owner = sales[i % sales.length];
    const name = people[i];
    const company = companies[i];
    const email = `${name.split(' ')[0].toLowerCase()}@${company.toLowerCase().replace(/^(pt|cv) /, '').replace(/[^a-z]/g, '')}.co.id`;
    const value = Math.round((5 + rand() * 120)) * 1_000_000; // Rp 5 jt - 125 jt
    // Lead baru dibuat belakangan ini, lead lain tersebar 6 bulan terakhir.
    const createdAt = daysAgo(Math.floor(rand() * (stage === LeadStage.NEW ? 15 : 170)));
    const closed = stage === LeadStage.WON || stage === LeadStage.LOST;

    let customerId: string | undefined;
    if (stage === LeadStage.WON) {
      const customer = await prisma.customer.create({
        data: { name, company, email, phone: `08${Math.floor(1e9 + rand() * 9e9)}`, ownerId: owner.id, createdAt },
      });
      customerId = customer.id;

      // 1-3 transaksi per pelanggan, tersebar 6 bulan terakhir
      const count = 1 + Math.floor(rand() * 3);
      for (let t = 0; t < count; t++) {
        const created = daysAgo(Math.floor(rand() * 165));
        const due = new Date(created.getTime() + 14 * 24 * 60 * 60 * 1000);
        const status = due > new Date() ? pick([TransactionStatus.PENDING, TransactionStatus.PAID]) : rand() < 0.85 ? TransactionStatus.PAID : TransactionStatus.OVERDUE;
        const ym = `${created.getFullYear()}${String(created.getMonth() + 1).padStart(2, '0')}`;
        await prisma.transaction.create({
          data: {
            invoiceNumber: `INV-${ym}-${String(i * 10 + t + 1).padStart(4, '0')}`,
            description: pick(['Lisensi software tahunan', 'Paket implementasi', 'Langganan bulanan', 'Pelatihan tim']),
            amount: Math.round(value / count / 100_000) * 100_000,
            status,
            dueDate: due,
            paidAt: status === TransactionStatus.PAID ? new Date(Math.min(due.getTime(), created.getTime() + rand() * 12 * 864e5)) : null,
            customerId,
            createdAt: created,
          },
        });
      }
    }

    const lead = await prisma.lead.create({
      data: {
        name, company, email, value, stage, createdAt,
        phone: `08${Math.floor(1e9 + rand() * 9e9)}`,
        source: pick(sources),
        notes: pick(['Tertarik paket bisnis.', 'Minta demo produk minggu depan.', 'Butuh integrasi dengan sistem lama.', null]),
        ownerId: owner.id,
        customerId,
        closedAt: closed ? daysAgo(Math.floor(rand() * 30)) : null,
      },
    });

    // 1-4 aktivitas per lead
    const nAct = 1 + Math.floor(rand() * 4);
    for (let a = 0; a < nAct; a++) {
      const type = pick([ActivityType.CALL, ActivityType.EMAIL, ActivityType.MEETING, ActivityType.NOTE]);
      const subjects: Record<ActivityType, string[]> = {
        CALL: ['Telepon perkenalan produk', 'Follow-up penawaran', 'Konfirmasi kebutuhan'],
        EMAIL: ['Kirim proposal harga', 'Kirim brosur produk', 'Email ringkasan meeting'],
        MEETING: ['Demo produk', 'Meeting negosiasi harga', 'Presentasi ke direksi'],
        NOTE: ['Catatan kebutuhan klien', 'Klien minta diskon 10%', 'Keputusan menunggu rapat internal'],
      };
      await prisma.activity.create({
        data: {
          type,
          subject: pick(subjects[type]),
          description: rand() < 0.5 ? 'Respon klien positif, lanjutkan ke tahap berikutnya.' : null,
          date: daysAgo(Math.floor(rand() * 40)),
          userId: owner.id,
          leadId: lead.id,
          customerId,
        },
      });
    }
  }

  // Pastikan bulan berjalan punya beberapa transaksi lunas agar dashboard terisi.
  const customers = await prisma.customer.findMany({ take: 5 });
  const today = new Date();
  for (const [k, c] of customers.entries()) {
    const paidAt = new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - k * 3));
    await prisma.transaction.create({
      data: {
        invoiceNumber: `INV-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}-${String(900 + k).padStart(4, '0')}`,
        description: 'Perpanjangan lisensi',
        amount: (15 + k * 7) * 1_000_000,
        status: TransactionStatus.PAID,
        dueDate: paidAt,
        paidAt,
        customerId: c.id,
        createdAt: paidAt,
      },
    });
  }

  console.log('Selesai. Login dengan admin@nexcrm.id / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
