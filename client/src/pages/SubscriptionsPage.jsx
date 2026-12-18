import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import SubscriptionFilters from '../components/SubscriptionFilters';
import SubscriptionTable from '../components/SubscriptionTable';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import Spinner from '../components/Spinner';
import { EmptyState, ErrorState } from '../components/StateMessages';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { deleteSubscription, listSubscriptions, renewSubscription } from '../api/subscriptions';
import { formatDate } from '../utils/format';

const PAGE_SIZE = 10;

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const toast = useToast();

  // Filters live in the URL, so they survive a refresh and the back button works.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = {
    q: searchParams.get('q') ?? '',
    status: searchParams.get('status') ?? '',
    category: searchParams.get('category') ?? '',
    sort: searchParams.get('sort') ?? 'renewal',
  };
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const hasFilters = Boolean(filters.q || filters.status || filters.category);

  const { data, error, loading, reload } = useApi(
    () => listSubscriptions({ ...filters, page, limit: PAGE_SIZE }),
    [searchParams.toString()],
  );

  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  // Changing a filter starts again from page 1.
  const updateFilters = useCallback(
    (changes) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        next.delete('page');
        return next;
      });
    },
    [setSearchParams],
  );

  function goToPage(nextPage) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (nextPage > 1) next.set('page', String(nextPage));
      else next.delete('page');
      return next;
    });
  }

  async function handleRenew(subscription) {
    setBusyId(subscription.id);
    try {
      const renewed = await renewSubscription(subscription.id);
      toast.success(`${renewed.name} renewed. Next renewal: ${formatDate(renewed.nextRenewalDate)}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    const subscription = toDelete;
    setBusyId(subscription.id);
    try {
      await deleteSubscription(subscription.id);
      toast.success(`${subscription.name} deleted`);
      setToDelete(null);
      // Deleting the last row of a page: step back a page instead of showing an empty one.
      if (data?.data.length === 1 && page > 1) goToPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const closeDialog = useCallback(() => setToDelete(null), []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Subscriptions</h1>
          <p className="text-sm text-slate-500">Everything you pay for, in one list.</p>
        </div>
        <Link to="/subscriptions/new" className="btn-primary">
          + Add subscription
        </Link>
      </div>

      <SubscriptionFilters filters={filters} onChange={updateFilters} />

      {loading && !data && <Spinner />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {!error && data && data.total === 0 && !hasFilters && (
        <EmptyState
          title="No subscriptions yet"
          message="Add the services you pay for (cloud, tools, streaming) to see your real monthly spend."
          action={
            <Link to="/subscriptions/new" className="btn-primary">
              Add your first subscription
            </Link>
          }
        />
      )}
      {!error && data && data.total === 0 && hasFilters && (
        <EmptyState
          title="No matches"
          message="No subscriptions match these filters."
          action={
            <button
              type="button"
              className="btn-secondary"
              onClick={() => updateFilters({ q: '', status: '', category: '' })}
            >
              Clear filters
            </button>
          }
        />
      )}

      {!error && data && data.total > 0 && (
        <div className={loading ? 'opacity-60 transition-opacity' : ''}>
          <SubscriptionTable
            subscriptions={data.data}
            currency={user?.currency}
            busyId={busyId}
            onRenew={handleRenew}
            onDelete={setToDelete}
          />
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPageChange={goToPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete subscription?"
        message={toDelete ? `"${toDelete.name}" will be removed permanently.` : ''}
        confirmLabel="Delete"
        busy={Boolean(toDelete) && busyId === toDelete?.id}
        onConfirm={confirmDelete}
        onCancel={closeDialog}
      />
    </div>
  );
}
