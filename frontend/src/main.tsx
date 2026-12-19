import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
const queryClient = new QueryClient({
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
              <Toaster
                position="top-right"
                richColors
                closeButton
                toastOptions={{ className: '!rounded-xl !font-sans' }}
              />
            </AuthProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </SmoothScroll>
    </MotionConfig>
  </StrictMode>,
);
