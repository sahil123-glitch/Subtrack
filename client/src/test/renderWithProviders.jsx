import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';

import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastProvider';

export const testUser = { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', currency: 'INR' };

/**
 * Renders `ui` inside a router, the toast provider and a fake auth context.
 * `routes` lets a test add destination pages (e.g. { '/login': <p>Login page</p> }).
 */
export function renderWithProviders(
  ui,
  { route = '/', path = '/', auth = {}, routes = {} } = {},
) {
  const authValue = {
    user: testUser,
    status: 'ready',
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...auth,
  };

  const result = render(
    <MemoryRouter
      initialEntries={[route]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <ToastProvider>
        <AuthContext.Provider value={authValue}>
          <Routes>
            <Route path={path} element={ui} />
            {Object.entries(routes).map(([routePath, element]) => (
              <Route key={routePath} path={routePath} element={element} />
            ))}
          </Routes>
        </AuthContext.Provider>
      </ToastProvider>
    </MemoryRouter>,
  );
  return { ...result, authValue };
}
