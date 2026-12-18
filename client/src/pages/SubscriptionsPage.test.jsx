import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import SubscriptionsPage from './SubscriptionsPage';
import { renderWithProviders } from '../test/renderWithProviders';
import { deleteSubscription, listSubscriptions } from '../api/subscriptions';

vi.mock('../api/subscriptions', () => ({
  listSubscriptions: vi.fn(),
  deleteSubscription: vi.fn(),
  renewSubscription: vi.fn(),
}));

const aws = {
  id: 's1',
  name: 'AWS',
  provider: 'Amazon',
  category: 'Cloud',
  cost: 4200,
  billingCycle: 'monthly',
  nextRenewalDate: '2027-01-15T00:00:00.000Z',
  status: 'active',
  owner: 'Ops',
};

const page = (data) => ({ data, page: 1, limit: 10, total: data.length, totalPages: 1 });

function renderPage(route = '/subscriptions') {
  return renderWithProviders(<SubscriptionsPage />, { route, path: '/subscriptions' });
}

afterEach(() => vi.clearAllMocks());

describe('SubscriptionsPage', () => {
  it('lists subscriptions with formatted cost and date', async () => {
    listSubscriptions.mockResolvedValue(page([aws]));
    renderPage();

    expect(await screen.findByRole('link', { name: 'AWS' })).toBeInTheDocument();
    expect(screen.getByText('₹4,200.00')).toBeInTheDocument();
    expect(screen.getByText('15 Jan 2027')).toBeInTheDocument();
    expect(listSubscriptions).toHaveBeenCalledWith({
      q: '',
      status: '',
      category: '',
      sort: 'renewal',
      page: 1,
      limit: 10,
    });
  });

  it('reads filters from the URL and refetches when a filter changes', async () => {
    listSubscriptions.mockResolvedValue(page([aws]));
    renderPage('/subscriptions?category=Cloud&page=2');

    await screen.findByRole('link', { name: 'AWS' });
    expect(listSubscriptions).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'Cloud', page: 2 }));

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'paused');

    // A new filter starts again at page 1.
    await waitFor(() =>
      expect(listSubscriptions).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: 'Cloud', status: 'paused', page: 1 }),
      ),
    );
  });

  it('asks for confirmation before deleting, then refreshes the list', async () => {
    listSubscriptions.mockResolvedValueOnce(page([aws])).mockResolvedValueOnce(page([]));
    deleteSubscription.mockResolvedValue(undefined);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete AWS' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete subscription?' });
    expect(dialog).toHaveTextContent('"AWS" will be removed permanently.');
    expect(deleteSubscription).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deleteSubscription).toHaveBeenCalledWith('s1');
    expect(await screen.findByText('AWS deleted')).toBeInTheDocument();
    expect(await screen.findByText('No subscriptions yet')).toBeInTheDocument();
  });

  it('cancelling the dialog deletes nothing', async () => {
    listSubscriptions.mockResolvedValue(page([aws]));
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete AWS' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deleteSubscription).not.toHaveBeenCalled();
  });

  it('shows "no matches" with a way to clear filters', async () => {
    listSubscriptions.mockResolvedValue(page([]));
    renderPage('/subscriptions?q=zzz');

    expect(await screen.findByText('No matches')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() =>
      expect(listSubscriptions).toHaveBeenLastCalledWith(expect.objectContaining({ q: '' })),
    );
  });
});
