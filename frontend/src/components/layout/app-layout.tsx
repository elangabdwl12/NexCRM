import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  CalendarClock,
  KanbanSquare,
  LayoutDashboard,
  Loader2,
  LogOut,
  History,
  Menu,
  Moon,
  Receipt,
  Search,
  Sun,
  Target,
  UserCog,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/context/theme';
import { api } from '@/lib/api';
import { ROLES } from '@/lib/constants';
import { formatDate, formatRupiah } from '@/lib/format';
import type { DashboardSummary, Role } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { EASE, PageTransition } from '@/components/motion';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Menu sidebar. `roles` = siapa saja yang boleh melihat menu ini. */
const NAV: { to: string; label: string; icon: React.ElementType; roles?: Role[] }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leads', label: 'Leads', icon: Target },
  { to: '/pipeline', label: 'Pipeline', icon: KanbanSquare },
  { to: '/customers', label: 'Pelanggan', icon: Users },
  { to: '/activities', label: 'Aktivitas', icon: CalendarClock },
  { to: '/transactions', label: 'Transaksi', icon: Receipt },
  { to: '/reports', label: 'Laporan', icon: BarChart3 },
  { to: '/users', label: 'Pengguna', icon: UserCog, roles: ['ADMIN', 'MANAGER'] },
  { to: '/audit', label: 'Riwayat', icon: History, roles: ['ADMIN', 'MANAGER'] },
];

/**
 * Kerangka halaman setelah login: sidebar kiri + topbar + konten.
 * Jika belum login, user diarahkan ke /login.
 */
/**
 * Layar memuat saat aplikasi dibuka.
 * Di demo online (paket gratis), server "tidur" jika lama tidak dipakai dan butuh
 * sekitar satu menit untuk menyala. Setelah 4 detik, tampilkan penjelasan agar pengunjung mau menunggu.
 */
function StartupLoader() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 px-6 text-center text-muted-foreground">
      <motion.div
        className="flex size-12 items-center justify-center rounded-2xl bg-ink text-lg font-extrabold text-lime"
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        N
      </motion.div>
      <Loader2 className="size-5 animate-spin" aria-label="Memuat" />
      {slow && (
        <p className="max-w-xs text-sm" role="status">
          Server demo sedang dinyalakan. Biasanya butuh sekitar 1 menit, mohon tunggu.
        </p>
      )}
    </div>
  );
}

export function AppLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) return <StartupLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-screen lg:pl-64">
      {/* Latar gelap saat sidebar mobile terbuka */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-30 bg-ink/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>
      <Sidebar open={mobileOpen} onClose={() => setMobileOpen(false)} role={user.role} />
      <Topbar onMenu={() => setMobileOpen(true)} />
      <main className="mx-auto w-full max-w-[1320px] p-4 sm:p-6 lg:p-8">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
    </div>
  );
}

function Sidebar({ open, onClose, role }: { open: boolean; onClose: () => void; role: Role }) {
  return (
    <aside
      data-lenis-prevent
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar text-sidebar-foreground transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
      aria-label="Navigasi utama"
    >
      <div className="flex h-[72px] items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-lime text-base font-extrabold text-ink shadow-[0_0_24px_-4px_rgb(163_230_53/0.6)]">
            N
          </div>
          <span className="text-lg font-bold tracking-tight text-white">NexCRM</span>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-sidebar-foreground hover:bg-sidebar-muted hover:text-white lg:hidden"
          onClick={onClose}
          aria-label="Tutup menu"
        >
          <X />
        </Button>
      </div>
      <p className="px-6 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">Menu</p>
      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV.filter((n) => !n.roles || n.roles.includes(role)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-lime',
                isActive ? 'text-ink' : 'hover:bg-sidebar-muted hover:text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                {/* layoutId: penanda menu aktif "meluncur" ke menu yang baru dipilih */}
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-xl bg-lime"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon className="relative size-[18px] transition-transform duration-200 group-hover:scale-110" />
                <span className="relative">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="m-4 rounded-2xl bg-sidebar-muted p-4">
        <p className="text-xs text-sidebar-foreground/70">Masuk sebagai</p>
        <p className="mt-0.5 text-sm font-semibold text-white">{ROLES[role]}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-lime"
            initial={{ width: 0 }}
            animate={{ width: role === 'ADMIN' ? '100%' : role === 'MANAGER' ? '70%' : '40%' }}
            transition={{ duration: 1, ease: EASE, delay: 0.3 }}
          />
        </div>
        <p className="mt-2 text-[11px] text-sidebar-foreground/60">
          {role === 'ADMIN' ? 'Akses penuh' : role === 'MANAGER' ? 'Akses tim' : 'Akses data sendiri'}
        </p>
      </div>
    </aside>
  );
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  // Notifikasi = tagihan yang menunggu/terlambat. Data diambil dari ringkasan dashboard
  // (TanStack Query memakai cache yang sama dengan halaman dashboard).
  const { data } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardSummary>('/dashboard/summary'),
  });
  const alerts = data?.dueInvoices ?? [];
  const overdue = alerts.filter((t) => t.status === 'OVERDUE').length;

  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Buka menu">
        <Menu />
      </Button>

      <form
        role="search"
        className="relative w-full max-w-md"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(`/leads?search=${encodeURIComponent(search)}`);
        }}
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari lead, perusahaan, email..."
          aria-label="Cari lead"
          className="h-11 w-full rounded-xl border border-border/70 bg-card pl-10 pr-3 text-sm shadow-card transition-[border-color,box-shadow] duration-200 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/25"
        />
      </form>

      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}>
          {theme === 'dark' ? <Sun /> : <Moon />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label={`Notifikasi, ${alerts.length} tagihan`}>
              <Bell />
              {alerts.length > 0 && (
                <span
                  className={cn(
                    'animate-pulse',
                    'absolute right-2 top-2 size-2 rounded-full ring-2 ring-background',
                    overdue ? 'bg-danger' : 'bg-lime',
                  )}
                />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-80">
            <DropdownMenuLabel className="font-semibold">Tagihan perlu perhatian</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {alerts.length === 0 && <p className="px-2.5 py-3 text-muted-foreground">Tidak ada tagihan tertunda.</p>}
            {alerts.map((t) => (
              <DropdownMenuItem key={t.id} onSelect={() => navigate('/transactions')} className="flex-col items-start gap-0.5">
                <span className="font-medium">
                  {t.customer?.company ?? t.customer?.name} · {formatRupiah(t.amount)}
                </span>
                <span className={cn('text-xs', t.status === 'OVERDUE' ? 'text-danger' : 'text-muted-foreground')}>
                  {t.status === 'OVERDUE' ? 'Terlambat sejak' : 'Jatuh tempo'} {formatDate(t.dueDate)}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ml-1 flex items-center gap-2.5 rounded-xl border border-transparent p-1.5 pr-2.5 transition-colors duration-200 hover:border-border hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Menu profil"
            >
              <Avatar name={user!.name} className="size-9 bg-ink text-lime dark:bg-lime dark:text-ink" />
              <span className="hidden whitespace-nowrap text-left text-sm leading-tight md:block">
                <span className="block font-semibold">{user!.name}</span>
                <span className="block text-xs text-muted-foreground">{ROLES[user!.role]}</span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>
              <div className="font-semibold">{user!.name}</div>
              <div className="text-xs text-muted-foreground">{user!.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/profile')}>
              <UserRound /> Profil saya
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={async () => {
                await logout();
                navigate('/login');
              }}
            >
              <LogOut /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
