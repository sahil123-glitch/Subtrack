import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import LoginPage from './LoginPage';
import { ApiRequestError } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';

function renderLogin(options = {}) {
  return renderWithProviders(<LoginPage />, {
    route: '/login',
    path: '/login',
    auth: { user: null },
    routes: { '/': <p>Dashboard page</p>, '/subscriptions': <p>Subscriptions page</p> },
    ...options,
  });
}

describe('LoginPage', () => {
  it('shows validation messages and does not call the API for empty input', async () => {
    const { authValue } = renderLogin();

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(authValue.login).not.toHaveBeenCalled();
  });

  it('flags an invalid email and clears the message once the user edits the field', async () => {
    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Email'), 'x');
    expect(screen.queryByText('Enter a valid email address')).not.toBeInTheDocument();
  });

  it('logs in with a trimmed email and goes to the dashboard', async () => {
    const login = vi.fn().mockResolvedValue({ id: 'u1' });
    renderLogin({ auth: { user: null, login } });

    await userEvent.type(screen.getByLabelText('Email'), '  asha@example.com ');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'password123' });
    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
  });

  it('returns to the page the user originally asked for', async () => {
    const login = vi.fn().mockResolvedValue({ id: 'u1' });
    renderLogin({
      route: { pathname: '/login', state: { from: { pathname: '/subscriptions' } } },
      auth: { user: null, login },
    });

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Subscriptions page')).toBeInTheDocument();
  });

  it('shows the server error for wrong credentials and lets the user retry', async () => {
    const login = vi.fn().mockRejectedValue(
      new ApiRequestError({ status: 401, code: 'UNAUTHORIZED', message: 'Invalid email or password' }),
    );
    renderLogin({ auth: { user: null, login } });

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });
});
