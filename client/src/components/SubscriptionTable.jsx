import { Link } from 'react-router-dom';

import StatusBadge from './StatusBadge';
import { CYCLE_LABELS, formatCurrency, formatDate } from '../utils/format';

export default function SubscriptionTable({ subscriptions, currency, busyId, onRenew, onDelete }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3">Name</th>
            <th scope="col" className="px-4 py-3">Category</th>
            <th scope="col" className="px-4 py-3 text-right">Cost</th>
            <th scope="col" className="px-4 py-3">Next renewal</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Owner</th>
            <th scope="col" className="px-4 py-3 text-right">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {subscriptions.map((subscription) => {
            const busy = busyId === subscription.id;
            return (
              <tr key={subscription.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/subscriptions/${subscription.id}/edit`} className="font-medium text-slate-900 hover:underline">
                    {subscription.name}
                  </Link>
                  {subscription.provider && <p className="text-xs text-slate-500">{subscription.provider}</p>}
                </td>
                <td className="px-4 py-3 text-slate-600">{subscription.category}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium">
                  {formatCurrency(subscription.cost, currency)}
                  <span className="text-xs font-normal text-slate-500">{CYCLE_LABELS[subscription.billingCycle]}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(subscription.nextRenewalDate)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={subscription.status} />
                </td>
                <td className="px-4 py-3 text-slate-600">{subscription.owner || '-'}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    {subscription.status !== 'cancelled' && (
                      <button
                        type="button"
                        className="rounded-md px-2 py-1 text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
                        disabled={busy}
                        onClick={() => onRenew(subscription)}
                        aria-label={`Mark ${subscription.name} as renewed`}
                      >
                        Mark renewed
                      </button>
                    )}
                    <Link
                      to={`/subscriptions/${subscription.id}/edit`}
                      className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100"
                      aria-label={`Edit ${subscription.name}`}
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="rounded-md px-2 py-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      disabled={busy}
                      onClick={() => onDelete(subscription)}
                      aria-label={`Delete ${subscription.name}`}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
