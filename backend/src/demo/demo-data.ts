/**
 * Data demo NexCRM: dipakai oleh seed (npm run db:seed) dan reset harian demo online.
 * PERINGATAN: fungsi ini MENGHAPUS semua data lama terlebih dahulu.
 */
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import {
  ActivityType,
  AuditAction,
  AuditEntity,
  LeadStage,
  Prisma,
  PrismaClient,
  Role,
  TransactionStatus,
} from '../generated/prisma/client.js';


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

export async function seedDemoData(prisma: PrismaClient) {
  state = 42; // mulai dari angka acak yang sama agar hasilnya selalu identik

  // 1) Siapkan semua data di memori dulu (id dibuat sendiri dengan randomUUID).
  // 2) Simpan sekaligus per tabel dengan createMany di dalam satu transaksi.
  // Hasilnya cepat (beberapa query saja, cocok untuk serverless) dan "semua atau tidak sama sekali":
  // jika gagal di tengah jalan, database kembali ke keadaan sebelumnya.
  const passwordHash = await bcrypt.hash('password123', 10); // semua akun demo: password123
  const user = (name: string, email: string, role: Role): Prisma.UserCreateManyInput => ({
    id: randomUUID(), name, email, role, passwordHash,
  });
  const sales = [
    user('Andi Pratama', 'andi@nexcrm.id', Role.SALES),
    user('Sari Wijaya', 'sari@nexcrm.id', Role.SALES),
    user('Dian Kusuma', 'dian@nexcrm.id', Role.SALES),
  ];
  const users = [user('Admin NexCRM', 'admin@nexcrm.id', Role.ADMIN), user('Rahmat Hidayat', 'manajer@nexcrm.id', Role.MANAGER), ...sales];

  const customers: Prisma.CustomerCreateManyInput[] = [];
  const transactions: Prisma.TransactionCreateManyInput[] = [];
  const leads: Prisma.LeadCreateManyInput[] = [];
  const activities: Prisma.ActivityCreateManyInput[] = [];

  const stagesPlan: LeadStage[] = [
    ...Array(6).fill(LeadStage.NEW),
    ...Array(5).fill(LeadStage.CONTACTED),
    ...Array(4).fill(LeadStage.PROPOSAL),
    ...Array(3).fill(LeadStage.NEGOTIATION),
    ...Array(9).fill(LeadStage.WON),
    ...Array(3).fill(LeadStage.LOST),
  ];
  const subjects: Record<ActivityType, string[]> = {
    CALL: ['Telepon perkenalan produk', 'Follow-up penawaran', 'Konfirmasi kebutuhan'],
    EMAIL: ['Kirim proposal harga', 'Kirim brosur produk', 'Email ringkasan meeting'],
    MEETING: ['Demo produk', 'Meeting negosiasi harga', 'Presentasi ke direksi'],
    NOTE: ['Catatan kebutuhan klien', 'Klien minta diskon 10%', 'Keputusan menunggu rapat internal'],
  };

  for (let i = 0; i < stagesPlan.length; i++) {
    const stage = stagesPlan[i];
    const owner = sales[i % sales.length];
    const name = people[i];
    const company = companies[i];
    const email = `${name.split(' ')[0].toLowerCase()}@${company.toLowerCase().replace(/^(pt|cv) /, '').replace(/[^a-z]/g, '')}.co.id`;
    const value = Math.round(5 + rand() * 120) * 1_000_000; // Rp 5 jt - 125 jt
    // Lead baru dibuat belakangan ini, lead lain tersebar 6 bulan terakhir.
    const createdAt = daysAgo(Math.floor(rand() * (stage === LeadStage.NEW ? 15 : 170)));
    const closed = stage === LeadStage.WON || stage === LeadStage.LOST;

    let customerId: string | undefined;
    if (stage === LeadStage.WON) {
      customerId = randomUUID();
      customers.push({ id: customerId, name, company, email, phone: `08${Math.floor(1e9 + rand() * 9e9)}`, ownerId: owner.id!, createdAt });

      // 1-3 transaksi per pelanggan, tersebar 6 bulan terakhir
      const count = 1 + Math.floor(rand() * 3);
      for (let t = 0; t < count; t++) {
        const created = daysAgo(Math.floor(rand() * 165));
        const due = new Date(created.getTime() + 14 * 24 * 60 * 60 * 1000);
        const status = due > new Date() ? pick([TransactionStatus.PENDING, TransactionStatus.PAID]) : rand() < 0.85 ? TransactionStatus.PAID : TransactionStatus.OVERDUE;
        const ym = `${created.getFullYear()}${String(created.getMonth() + 1).padStart(2, '0')}`;
        transactions.push({
          invoiceNumber: `INV-${ym}-${String(i * 10 + t + 1).padStart(4, '0')}`,
          description: pick(['Lisensi software tahunan', 'Paket implementasi', 'Langganan bulanan', 'Pelatihan tim']),
          amount: Math.round(value / count / 100_000) * 100_000,
          status,
          dueDate: due,
          paidAt: status === TransactionStatus.PAID ? new Date(Math.min(due.getTime(), created.getTime() + rand() * 12 * 864e5)) : null,
          customerId,
          createdAt: created,
        });
      }
    }

    const leadId = randomUUID();
    leads.push({
      id: leadId, name, company, email, value, stage, createdAt,
      phone: `08${Math.floor(1e9 + rand() * 9e9)}`,
      source: pick(sources),
      notes: pick(['Tertarik paket bisnis.', 'Minta demo produk minggu depan.', 'Butuh integrasi dengan sistem lama.', null]),
      ownerId: owner.id!,
      customerId,
      closedAt: closed ? daysAgo(Math.floor(rand() * 30)) : null,
    });

    // 1-4 aktivitas per lead
    const nAct = 1 + Math.floor(rand() * 4);
    for (let a = 0; a < nAct; a++) {
      const type = pick([ActivityType.CALL, ActivityType.EMAIL, ActivityType.MEETING, ActivityType.NOTE]);
      activities.push({
        type,
        subject: pick(subjects[type]),
        description: rand() < 0.5 ? 'Respon klien positif, lanjutkan ke tahap berikutnya.' : null,
        date: daysAgo(Math.floor(rand() * 40)),
        userId: owner.id!,
        leadId,
        customerId,
      });
    }
  }

  // Pastikan bulan berjalan punya beberapa transaksi lunas agar dashboard terisi.
  const today = new Date();
  customers.slice(0, 5).forEach((c, k) => {
    const paidAt = new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - k * 3));
    transactions.push({
      invoiceNumber: `INV-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}-${String(900 + k).padStart(4, '0')}`,
      description: 'Perpanjangan lisensi',
      amount: (15 + k * 7) * 1_000_000,
      status: TransactionStatus.PAID,
      dueDate: paidAt,
      paidAt,
      customerId: c.id!,
      createdAt: paidAt,
    });
  });

  const auditLogs = buildAuditLogs(users, leads, customers, transactions);

  console.log('Menghapus data lama dan menyimpan data demo...');
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.lead.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.user.deleteMany(),
    prisma.user.createMany({ data: users }),
    prisma.customer.createMany({ data: customers }),
    prisma.transaction.createMany({ data: transactions }),
    prisma.lead.createMany({ data: leads }),
    prisma.activity.createMany({ data: activities }),
    prisma.auditLog.createMany({ data: auditLogs }),
  ]);
  console.log(`Selesai: ${users.length} pengguna, ${leads.length} lead, ${customers.length} pelanggan, ${transactions.length} transaksi, ${activities.length} aktivitas, ${auditLogs.length} riwayat. Login: admin@nexcrm.id / password123`);
}

/**
 * Riwayat (audit log) contoh, disusun dari data demo di atas, supaya halaman Riwayat langsung terisi:
 * lead dibuat → tahapnya naik satu per satu → (Deal) jadi pelanggan, invoice ditandai lunas,
 * ditambah beberapa login dan satu login gagal.
 */
function buildAuditLogs(
  users: Prisma.UserCreateManyInput[],
  leads: Prisma.LeadCreateManyInput[],
  customers: Prisma.CustomerCreateManyInput[],
  transactions: Prisma.TransactionCreateManyInput[],
): Prisma.AuditLogCreateManyInput[] {
  const logs: Prisma.AuditLogCreateManyInput[] = [];
  const nameOf = (id: string) => users.find((u) => u.id === id)!.name;
  const at = (d: Date | string) => new Date(d);
  const ORDER: LeadStage[] = [LeadStage.NEW, LeadStage.CONTACTED, LeadStage.PROPOSAL, LeadStage.NEGOTIATION];

  for (const lead of leads) {
    const actor = { actorId: lead.ownerId, actorName: nameOf(lead.ownerId) };
    const created = at(lead.createdAt!);
    logs.push({
      ...actor,
      action: AuditAction.CREATE,
      entityType: AuditEntity.LEAD,
      entityId: lead.id,
      entityLabel: lead.name,
      changes: [
        { field: 'company', from: null, to: lead.company ?? null },
        { field: 'value', from: null, to: Number(lead.value) },
        { field: 'stage', from: null, to: LeadStage.NEW },
      ],
      createdAt: created,
    });

    // Jalur tahap: NEW → ... → tahap akhir. LOST berhenti di tahap acak sebelum gagal.
    const stage = lead.stage!;
    const path: LeadStage[] =
      stage === LeadStage.WON
        ? [...ORDER, LeadStage.WON]
        : stage === LeadStage.LOST
          ? [...ORDER.slice(0, 2 + Math.floor(rand() * 3)), LeadStage.LOST]
          : ORDER.slice(0, ORDER.indexOf(stage) + 1);
    // Lead yang masih berjalan: perubahan tahap terakhir terjadi dalam 1-10 hari terakhir.
    const end = lead.closedAt
      ? at(lead.closedAt)
      : new Date(Math.max(created.getTime() + 3600_000, Date.now() - (1 + rand() * 9) * 864e5));
    const step = (end.getTime() - created.getTime()) / Math.max(path.length - 1, 1);
    for (let k = 1; k < path.length; k++) {
      const when = new Date(created.getTime() + step * k);
      logs.push({
        ...actor,
        action: AuditAction.UPDATE,
        entityType: AuditEntity.LEAD,
        entityId: lead.id,
        entityLabel: lead.name,
        changes: [{ field: 'stage', from: path[k - 1], to: path[k] }],
        createdAt: when,
      });
      if (path[k] === LeadStage.WON && lead.customerId) {
        const c = customers.find((x) => x.id === lead.customerId)!;
        logs.push({
          ...actor,
          action: AuditAction.CREATE,
          entityType: AuditEntity.CUSTOMER,
          entityId: c.id,
          entityLabel: c.company ?? c.name,
          changes: [{ field: 'fromLead', from: null, to: lead.name }],
          createdAt: new Date(when.getTime() + 1000),
        });
      }
    }
  }

  // Invoice yang lunas: catat perubahan status menjadi PAID.
  for (const t of transactions) {
    if (t.status !== TransactionStatus.PAID || !t.paidAt) continue;
    const c = customers.find((x) => x.id === t.customerId)!;
    logs.push({
      actorId: c.ownerId,
      actorName: nameOf(c.ownerId),
      action: AuditAction.UPDATE,
      entityType: AuditEntity.TRANSACTION,
      entityLabel: t.invoiceNumber,
      changes: [{ field: 'status', from: TransactionStatus.PENDING, to: TransactionStatus.PAID }],
      createdAt: at(t.paidAt),
    });
  }

  // Beberapa login terakhir + satu percobaan login gagal.
  users.forEach((u, k) => {
    logs.push({
      actorId: u.id,
      actorName: u.name,
      action: AuditAction.LOGIN,
      entityType: AuditEntity.USER,
      entityId: u.id,
      entityLabel: u.name,
      ip: '103.10.x.x', // di demo IP selalu disamarkan
      createdAt: new Date(Date.now() - (k + 1) * 5 * 3600_000),
    });
  });
  logs.push({
    actorName: 'Tidak dikenal',
    action: AuditAction.LOGIN_FAILED,
    entityType: AuditEntity.USER,
    entityId: users[0].id,
    entityLabel: users[0].email,
    ip: '45.83.x.x',
    createdAt: new Date(Date.now() - 26 * 3600_000),
  });

  return logs;
}
