import { api } from './client';

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

export async function login(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data.user;
}

export async function register(details) {
  const { data } = await api.post('/auth/register', details);
  return data.user;
}

export async function logout() {
  await api.post('/auth/logout');
}
