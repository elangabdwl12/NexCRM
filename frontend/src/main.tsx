import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router';
import { Toaster } from 'sonner';
import { MotionConfig } from 'motion/react';
import { SmoothScroll } from '@/components/motion';
import { AuthProvider } from '@/context/auth';
import App from './App';
import './index.css';

/**
 * QueryClient (TanStack Query) mengelola data dari API:
 * caching, loading state, dan memuat ulang data setelah ada perubahan.
 */
const queryClient: QueryClient = new QueryClient({
  // Setiap perubahan data yang berhasil membuat catatan riwayat baru di server,
  // jadi data riwayat (audit log) di cache ditandai usang agar diambil ulang.
  mutationCache: new MutationCache({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['audit-logs'] }),
  }),
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* reducedMotion="user": animasi Motion otomatis diperhalus jika pengguna memilih "kurangi gerakan" */}
    <MotionConfig reducedMotion="user">
      <SmoothScroll>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AuthProvider>
              <App />
              {/* Notifikasi bergaya NexCRM: kartu putih/gelap, ikon lime untuk sukses */}
              <Toaster
                position="top-right"
                closeButton
                toastOptions={{
                  classNames: {
                    toast: '!rounded-xl !border-border !bg-card !text-foreground !shadow-lift !font-sans !gap-2.5',
                    description: '!text-muted-foreground',
                    success: '[&_[data-icon]]:!text-primary-strong !border-l-4 !border-l-lime',
                    error: '[&_[data-icon]]:!text-danger !border-l-4 !border-l-danger',
                    closeButton: '!bg-card !border-border !text-muted-foreground',
                  },
                }}
              />
            </AuthProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </SmoothScroll>
    </MotionConfig>
  </StrictMode>,
);
