import { useState } from 'react';
import { Link } from 'react-router-dom';

import StatCard from '../components/StatCard';
import CategoryBreakdown from '../components/CategoryBreakdown';
import RenewalList from '../components/RenewalList';
import Spinner from '../components/Spinner';
import { EmptyState, ErrorState } from '../components/StateMessages';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getSummary } from '../api/stats';
import { renewSubscription } from '../api/subscriptions';
import { formatCurrency, formatDate } from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data: summary, error, loading, reload } = useApi(getSummary, []);
  const [busyId, setBusyId] = useState(null);

  async function handleRenew(item) {
    setBusyId(item.id);
    try {
      const renewed = await renewSubscription(item.id);
      toast.success(`${renewed.name} renewed. Next renewal: ${formatDate(renewed.nextRenewalDate)}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !summary) return <Spinner label="Loading your dashboard..." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const currency = user?.currency;
  const firstName = user?.name?.split(' ')[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Hi {firstName}</h1>
        <p className="text-sm text-slate-500">Here is what you pay for, and what renews next.</p>
      </div>

      {summary.counts.total === 0 ? (
        <EmptyState
          title="Start by adding a subscription"
          message="Add your cloud accounts, tools and streaming services to see your true monthly spend and upcoming renewals."
          action={
            <Link to="/subscriptions/new" className="btn-primary">
              Add your first subscription
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Monthly spend"
              value={formatCurrency(summary.monthlyTotal, currency)}
              hint="Active subscriptions, yearly and quarterly spread per month"
            />
            <StatCard label="Yearly spend" value={formatCurrency(summary.yearlyTotal, currency)} />
            <StatCard
              label="Active subscriptions"
              value={summary.counts.active}
              hint={`${summary.counts.paused} paused · ${summary.counts.cancelled} cancelled`}
            />
            <StatCard
              label="Renewing this week"
              value={summary.dueThisWeek}
              tone={summary.dueThisWeek > 0 ? 'warning' : 'default'}
              hint={summary.overdue.length > 0 ? `${summary.overdue.length} overdue` : 'Nothing overdue'}
            />
          </div>

          {summary.overdue.length > 0 && (
            <RenewalList
              title="Overdue: renewal date has passed"
              items={summary.overdue}
              currency={currency}
              busyId={busyId}
              onRenew={handleRenew}
              tone="danger"
            />
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <RenewalList
              title="Renewing in the next 30 days"
              items={summary.upcomingRenewals}
              emptyText="Nothing renews in the next 30 days."
              currency={currency}
              busyId={busyId}
              onRenew={handleRenew}
            />
            <CategoryBreakdown categories={summary.byCategory} total={summary.monthlyTotal} currency={currency} />
          </div>
        </>
      )}
    </div>
  );
}
