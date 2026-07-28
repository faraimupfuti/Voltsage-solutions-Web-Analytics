export default function TopList({ title, rows, labelKey, valueKey }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey]) || 0));
  return (
    <div className="panel p-4">
      <div className="text-xs uppercase tracking-wide text-muted mb-3">{title}</div>
      {rows.length === 0 && <div className="text-sm text-muted py-4">No data yet</div>}
      <div className="space-y-2">
        {rows.map((row, i) => {
          const value = Number(row[valueKey]) || 0;
          const pct = (value / max) * 100;
          return (
            <div key={i} className="relative text-sm">
              <div className="absolute inset-y-0 left-0 bg-accentDim/40" style={{ width: `${pct}%` }} />
              <div className="relative flex justify-between px-2 py-1">
                <span className="truncate pr-2">{row[labelKey] || 'Unknown'}</span>
                <span className="font-mono mono-num text-muted">{value.toLocaleString()}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
