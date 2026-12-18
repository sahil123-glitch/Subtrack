import { formatCurrency } from '../utils/format';

/** Monthly spend per category as horizontal bars, widest = biggest share. Plain Tailwind, no chart library. */
export default function CategoryBreakdown({ categories, total, currency }) {
  return (
    <section className="card">
      <h2 className="text-base font-semibold text-slate-900">Monthly spend by category</h2>
      {categories.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No active subscriptions yet.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {categories.map(({ category, monthlyTotal, count }) => {
            const share = total > 0 ? Math.round((monthlyTotal / total) * 100) : 0;
            return (
              <li key={category}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {category} <span className="font-normal text-slate-400">({count})</span>
                  </span>
                  <span className="text-slate-600">
                    {formatCurrency(monthlyTotal, currency)} · {share}%
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2 rounded-full bg-slate-100"
                  role="meter"
                  aria-label={`${category} share of monthly spend`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={share}
                >
                  <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${share}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
