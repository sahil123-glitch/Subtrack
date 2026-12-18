import { api } from './client';

/** params: { q, status, category, sort, page, limit }. Empty values are left out. */
export async function listSubscriptions(params = {}) {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
  const { data } = await api.get('/subscriptions', { params: query });
  return data; // { data, page, limit, total, totalPages }
}

export async function getSubscription(id) {
  const { data } = await api.get(`/subscriptions/${id}`);
  return data.subscription;
}

export async function createSubscription(payload) {
  const { data } = await api.post('/subscriptions', payload);
  return data.subscription;
}

export async function updateSubscription(id, changes) {
  const { data } = await api.patch(`/subscriptions/${id}`, changes);
  return data.subscription;
}

export async function deleteSubscription(id) {
  await api.delete(`/subscriptions/${id}`);
}

export async function renewSubscription(id) {
  const { data } = await api.post(`/subscriptions/${id}/renew`);
  return data.subscription;
}
