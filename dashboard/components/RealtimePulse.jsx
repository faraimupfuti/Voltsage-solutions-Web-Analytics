'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function RealtimePulse({ siteId }) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!siteId) return;
    let cancelled = false;
    async function poll() {
      try {
        const data = await api(`/api/stats/${siteId}/realtime`);
        if (!cancelled) setActive(data.activeVisitors);
      } catch {
        /* transient network errors shouldn't crash the panel */
      }
    }
    poll();
    const interval = setInterval(poll, 10000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [siteId]);

  return (
    <div className="flex items-center gap-2 panel px-3 py-1.5">
      <span className={`w-1.5 h-1.5 rounded-full ${active > 0 ? 'bg-good pulse-dot' : 'bg-line'}`} />
      <span className="font-mono text-sm mono-num">{active === null ? '—' : active}</span>
      <span className="text-xs text-muted">active now</span>
    </div>
  );
}
