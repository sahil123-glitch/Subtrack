/** Shown when a list has nothing in it. */
export function EmptyState({ title, message, action }) {
  return (
    <div className="card flex flex-col items-center py-12 text-center">
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      {message && <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Shown when loading failed, with a way to try again. */
export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="card flex flex-col items-center border-rose-200 py-10 text-center">
      <h2 className="text-lg font-semibold text-rose-700">Something went wrong</h2>
      <p className="mt-1 text-sm text-slate-600">{error?.message ?? 'Could not load data.'}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-5">
          Try again
        </button>
      )}
    </div>
  );
}
