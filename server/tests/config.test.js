/**
 * Production configuration. config/env.js reads process.env once at load time, so each
 * case loads a fresh copy of the modules with a different environment.
 */
const BASE_ENV = { ...process.env };

function loadWith(overrides) {
  let modules;
  process.env = { ...BASE_ENV, ...overrides };
  jest.isolateModules(() => {
    modules = {
      env: require('../src/config/env'),
      authCookie: require('../src/utils/authCookie'),
    };
  });
  return modules;
}

afterEach(() => {
  process.env = { ...BASE_ENV };
  jest.restoreAllMocks();
});

function fakeResponse() {
  return { cookie: jest.fn(), clearCookie: jest.fn() };
}

describe('auth cookie settings', () => {
  it('uses Secure + SameSite=None in production (client and API on different domains)', () => {
    const { authCookie } = loadWith({ NODE_ENV: 'production', JWT_SECRET: 'a-real-production-secret-value' });
    const res = fakeResponse();

    authCookie.setAuthCookie(res, 'token');

    expect(res.cookie).toHaveBeenCalledWith(
      'subtrack_token',
      'token',
      expect.objectContaining({ httpOnly: true, secure: true, sameSite: 'none' }),
    );
  });

  it('uses SameSite=Lax without Secure in development (same origin via the Vite proxy)', () => {
    const { authCookie } = loadWith({ NODE_ENV: 'development' });
    const res = fakeResponse();

    authCookie.setAuthCookie(res, 'token');

    expect(res.cookie).toHaveBeenCalledWith(
      'subtrack_token',
      'token',
      expect.objectContaining({ httpOnly: true, secure: false, sameSite: 'lax' }),
    );
  });

  it('clears the cookie with the same attributes it was set with', () => {
    const { authCookie } = loadWith({ NODE_ENV: 'production', JWT_SECRET: 'a-real-production-secret-value' });
    const res = fakeResponse();

    authCookie.clearAuthCookie(res);

    expect(res.clearCookie).toHaveBeenCalledWith(
      'subtrack_token',
      expect.objectContaining({ secure: true, sameSite: 'none', path: '/' }),
    );
  });
});

describe('environment validation', () => {
  it('normalises CLIENT_ORIGIN: comma-separated, trimmed, no trailing slash', () => {
    const { env } = loadWith({ CLIENT_ORIGIN: 'https://subtrack.vercel.app/ , http://localhost:5173' });
    expect(env.clientOrigins).toEqual(['https://subtrack.vercel.app', 'http://localhost:5173']);
  });

  it('refuses to start in production with the example JWT secret', () => {
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit called');
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
      loadWith({ NODE_ENV: 'production', JWT_SECRET: 'change-me-to-a-long-random-string' }),
    ).toThrow('process.exit called');
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('refuses to start without MONGODB_URI', () => {
    jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit called');
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => loadWith({ MONGODB_URI: '' })).toThrow('process.exit called');
  });
});
