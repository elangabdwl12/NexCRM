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
      <Loader2 className="size-6 animate-spin" aria-label="Memuat" />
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
    <div className="min-h-screen lg:pl-56">
      {/* Latar gelap saat sidebar mobile terbuka */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}
      <Sidebar open={mobileOpen} onClose={() => setMobileOpen(false)} role={user.role} />
      <Topbar onMenu={() => setMobileOpen(true)} />
      <main className="mx-auto w-full max-w-[1280px] p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}

function Sidebar({ open, onClose, role }: { open: boolean; onClose: () => void; role: Role }) {
  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r bg-card transition-transform lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
      aria-label="Navigasi utama"
    >
      <div className="flex h-16 items-center justify-between px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">N</div>
          <span className="text-base font-bold">NexCRM</span>
        </div>
        <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onClose} aria-label="Tutup menu">
          <X />
        </Button>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-2">
        {NAV.filter((n) => !n.roles || n.roles.includes(role)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-primary-soft text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
        Masuk sebagai <span className="font-semibold text-foreground">{ROLES[role]}</span>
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
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur sm:px-6">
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
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari lead, perusahaan, email..."
          aria-label="Cari lead"
          className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                    'absolute right-2 top-2 size-2 rounded-full ring-2 ring-card',
                    overdue ? 'bg-danger' : 'bg-primary',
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
              className="ml-1 flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Menu profil"
            >
              <Avatar name={user!.name} className="size-8" />
              <span className="hidden text-left text-sm leading-tight md:block">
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
