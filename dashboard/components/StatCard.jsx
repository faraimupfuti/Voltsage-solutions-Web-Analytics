export default function StatCard({ label, value, suffix }) {
  return (
    <div className="panel p-4">
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-2 font-mono text-2xl mono-num">
        {value}
        {suffix && <span className="text-sm text-muted ml-1">{suffix}</span>}
      </div>
    </div>
  );
}
