export default function Spinner({ label = 'Loading...', fullPage = false }) {
  const spinner = (
    <div role="status" className="flex items-center justify-center gap-3 py-10 text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
  return fullPage ? <div className="flex min-h-screen items-center justify-center">{spinner}</div> : spinner;
}
