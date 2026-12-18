import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import DashboardPage from './DashboardPage';
import { renderWithProviders } from '../test/renderWithProviders';
import { getSummary } from '../api/stats';
import { renewSubscription } from '../api/subscriptions';

vi.mock('../api/stats', () => ({ getSummary: vi.fn() }));
vi.mock('../api/subscriptions', () => ({ renewSubscription: vi.fn() }));

const upcoming = {
  id: 's1',
  name: 'Netflix',
  cost: 649,
  billingCycle: 'monthly',
  nextRenewalDate: '2027-01-12T00:00:00.000Z',
  daysUntil: 2,
};

const summary = {
  monthlyTotal: 4400,
  yearlyTotal: 52800,
  counts: { active: 3, paused: 1, cancelled: 1, total: 5 },
  byCategory: [
    { category: 'Cloud', monthlyTotal: 3400, count: 2 },
    { category: 'DevTools', monthlyTotal: 1000, count: 1 },
  ],
  upcomingRenewals: [upcoming],
  dueThisWeek: 1,
  overdue: [],
};

afterEach(() => vi.clearAllMocks());

describe('DashboardPage', () => {
  it('shows totals, category shares and upcoming renewals', async () => {
    getSummary.mockResolvedValue(summary);
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('Hi Asha')).toBeInTheDocument();
    expect(screen.getByText('₹4,400.00')).toBeInTheDocument();
    expect(screen.getByText('₹52,800.00')).toBeInTheDocument();
    expect(screen.getByText('1 paused · 1 cancelled')).toBeInTheDocument();

    // 3400 / 4400 = 77%
    expect(screen.getByRole('meter', { name: 'Cloud share of monthly spend' })).toHaveAttribute(
      'aria-valuenow',
      '77',
    );
    const upcomingSection = screen.getByRole('heading', { name: 'Renewing in the next 30 days' }).closest('section');
    expect(within(upcomingSection).getByText('Netflix')).toBeInTheDocument();
    expect(within(upcomingSection).getByText('in 2 days')).toBeInTheDocument();
  });

  it('marks a renewal as renewed and reloads the summary', async () => {
    getSummary.mockResolvedValue(summary);
    renewSubscription.mockResolvedValue({ ...upcoming, nextRenewalDate: '2027-02-12T00:00:00.000Z' });
    renderWithProviders(<DashboardPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Mark Netflix as renewed' }));

    expect(renewSubscription).toHaveBeenCalledWith('s1');
    expect(await screen.findByText('Netflix renewed. Next renewal: 12 Feb 2027')).toBeInTheDocument();
    expect(getSummary).toHaveBeenCalledTimes(2);
  });

  it('shows a call to action when there is nothing yet', async () => {
    getSummary.mockResolvedValue({
      ...summary,
      monthlyTotal: 0,
      yearlyTotal: 0,
      counts: { active: 0, paused: 0, cancelled: 0, total: 0 },
      byCategory: [],
      upcomingRenewals: [],
      dueThisWeek: 0,
    });
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByRole('link', { name: 'Add your first subscription' })).toHaveAttribute(
      'href',
      '/subscriptions/new',
    );
  });

  it('shows an error with a retry button when loading fails', async () => {
    getSummary.mockRejectedValueOnce(new Error('Cannot reach the server')).mockResolvedValueOnce(summary);
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('Cannot reach the server')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('₹4,400.00')).toBeInTheDocument();
  });
});
