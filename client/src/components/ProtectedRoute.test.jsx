import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import ProtectedRoute from './ProtectedRoute';
import { AuthContext } from '../context/AuthContext';

function LoginProbe() {
  const location = useLocation();
  return <p>Login page (from {location.state?.from?.pathname})</p>;
}

function renderAt(path, auth) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/subscriptions" element={<p>Secret subscriptions</p>} />
          </Route>
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects to /login and remembers where the user wanted to go', () => {
    renderAt('/subscriptions', { user: null, status: 'ready' });

    expect(screen.getByText('Login page (from /subscriptions)')).toBeInTheDocument();
    expect(screen.queryByText('Secret subscriptions')).not.toBeInTheDocument();
  });

  it('waits while the session is being checked instead of redirecting', () => {
    renderAt('/subscriptions', { user: null, status: 'loading' });

    expect(screen.getByRole('status')).toHaveTextContent('Checking your session...');
    expect(screen.queryByText(/Login page/)).not.toBeInTheDocument();
  });

  it('renders the page for a logged-in user', () => {
    renderAt('/subscriptions', { user: { id: 'u1', name: 'Asha' }, status: 'ready' });

    expect(screen.getByText('Secret subscriptions')).toBeInTheDocument();
  });
});
