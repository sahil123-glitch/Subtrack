export default function StatCard({ label, value, hint, tone = 'default' }) {
  const valueColor = tone === 'warning' ? 'text-amber-600' : 'text-slate-900';
  return (
    <div className="card">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${valueColor}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
