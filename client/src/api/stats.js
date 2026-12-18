import { api } from './client';

/** { monthlyTotal, yearlyTotal, counts, byCategory, upcomingRenewals, dueThisWeek, overdue } */
export async function getSummary() {
  const { data } = await api.get('/stats/summary');
  return data;
}
