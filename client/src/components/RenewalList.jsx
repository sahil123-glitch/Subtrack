import { Link } from 'react-router-dom';
import { CYCLE_LABELS, formatCurrency, formatDate, formatDaysUntil } from '../utils/format';

/** A list of renewals with "Mark renewed". Used for "Upcoming" and "Overdue". */
export default function RenewalList({ title, items, emptyText, currency, busyId, onRenew, tone = 'default' }) {
  const badge = (days) => {
    if (days < 0) return 'bg-rose-50 text-rose-700';
    if (days <= 7) return 'bg-amber-50 text-amber-700';
    return 'bg-slate-100 text-slate-600';
  };

  return (
    <section className={`card ${tone === 'danger' ? 'border-rose-200' : ''}`}>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/subscriptions/${item.id}/edit`} className="font-medium text-slate-900 hover:underline">
                  {item.name}
                </Link>
                <p className="text-xs text-slate-500">
                  {formatDate(item.nextRenewalDate)} · {formatCurrency(item.cost, currency)}
                  {CYCLE_LABELS[item.billingCycle]}
                </p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge(item.daysUntil)}`}>
                {formatDaysUntil(item.daysUntil)}
              </span>
              <button
                type="button"
                className="rounded-md px-2 py-1 text-sm text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
                disabled={busyId === item.id}
                onClick={() => onRenew(item)}
                aria-label={`Mark ${item.name} as renewed`}
              >
                Mark renewed
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
