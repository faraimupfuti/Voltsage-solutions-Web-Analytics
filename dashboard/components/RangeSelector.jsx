const RANGES = [
  { value: '24h', label: '24H' },
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
];

export default function RangeSelector({ value, onChange }) {
  return (
    <div className="flex border border-line">
      {RANGES.map((r, i) => (
        <button
          key={r.value}
          onClick={() => onChange(r.value)}
          className={`px-3 py-1.5 text-xs font-mono tracking-wide ${i > 0 ? 'border-l border-line' : ''} ${
            value === r.value ? 'bg-accent text-bg' : 'text-muted hover:text-ink'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
