/**
 * App-level test: real routes, AuthProvider and ToastProvider; only the network is mocked.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

import App from './App';
import * as authApi from './api/auth';
import { getSummary } from './api/stats';
import { ApiRequestError } from './api/client';

vi.mock('./api/auth', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));
vi.mock('./api/stats', () => ({ getSummary: vi.fn() }));

const user = { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', currency: 'INR' };
const emptySummary = {
  monthlyTotal: 0,
  yearlyTotal: 0,
  counts: { active: 0, paused: 0, cancelled: 0, total: 0 },
  byCategory: [],
  upcomingRenewals: [],
  dueThisWeek: 0,
  overdue: [],
};
const notLoggedIn = new ApiRequestError({ status: 401, code: 'UNAUTHORIZED', message: 'Authentication required' });

function renderApp(path) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </MemoryRouter>,
  );
}

afterEach(() => vi.clearAllMocks());

describe('App', () => {
  it('sends a visitor without a session to the login page', async () => {
    authApi.getCurrentUser.mockRejectedValue(notLoggedIn);
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('restores an existing session on load and shows the dashboard', async () => {
    authApi.getCurrentUser.mockResolvedValue(user);
    getSummary.mockResolvedValue(emptySummary);
    renderApp('/');

    expect(await screen.findByText('Hi Asha')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first subscription' })).toBeInTheDocument();
  });

  it('logs in, then logs out back to the login page', async () => {
    authApi.getCurrentUser.mockRejectedValue(notLoggedIn);
    authApi.login.mockResolvedValue(user);
    authApi.logout.mockResolvedValue(undefined);
    getSummary.mockResolvedValue(emptySummary);
    renderApp('/');

    await userEvent.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Hi Asha')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(authApi.logout).toHaveBeenCalled();
  });

  it('shows the 404 page for unknown routes when logged in', async () => {
    authApi.getCurrentUser.mockResolvedValue(user);
    renderApp('/no-such-page');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
