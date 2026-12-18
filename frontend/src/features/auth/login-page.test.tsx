import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '@/context/auth';
import { LoginPage } from './login-page';

function renderLogin() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('LoginPage', () => {
  it('menampilkan pesan validasi saat form kosong dikirim', async () => {
    renderLogin();
    await userEvent.click(await screen.findByRole('button', { name: 'Masuk' }));
    expect(await screen.findByText('Email wajib diisi')).toBeInTheDocument();
    expect(screen.getByText('Password minimal 6 karakter')).toBeInTheDocument();
  });

  it('tombol akun demo mengisi email dan password', async () => {
    renderLogin();
    await userEvent.click(await screen.findByRole('button', { name: 'Manajer' }));
    expect(screen.getByLabelText('Email')).toHaveValue('manajer@nexcrm.id');
    expect(screen.getByLabelText('Password')).toHaveValue('password123');
  });
});
