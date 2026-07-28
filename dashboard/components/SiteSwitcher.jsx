'use client';
import { useState } from 'react';
import { api } from '../lib/api';

export default function SiteSwitcher({ sites, activeSiteId, onSelect, onSiteAdded }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    const site = await api('/api/sites', { method: 'POST', body: { name, domain } });
    setName('');
    setDomain('');
    setAdding(false);
    onSiteAdded(site);
  }

  return (
    <div className="flex flex-wrap items-center gap-1 mb-6">
      {sites.map((s) => (
        <button
          key={s.id}
          onClick={() => onSelect(s.id)}
          className={`px-3 py-1.5 text-xs font-mono border ${
            activeSiteId === s.id ? 'bg-accent text-bg border-accent' : 'border-line text-muted hover:text-ink'
          }`}
        >
          {s.name}
          <span className="block text-[10px] opacity-70">{s.domain}</span>
        </button>
      ))}

      {adding ? (
        <form onSubmit={handleAdd} className="flex items-center gap-1">
          <input
            autoFocus placeholder="Name" value={name} onChange={(e) => setName(e.target.value)}
            className="bg-panel border border-line px-2 py-1.5 text-xs w-24 focus:outline-none focus:border-accent"
          />
          <input
            placeholder="domain.com" value={domain} onChange={(e) => setDomain(e.target.value)}
            className="bg-panel border border-line px-2 py-1.5 text-xs w-28 focus:outline-none focus:border-accent"
          />
          <button type="submit" className="px-2 py-1.5 text-xs bg-accent text-bg">Add</button>
          <button type="button" onClick={() => setAdding(false)} className="px-2 py-1.5 text-xs text-muted">Cancel</button>
        </form>
      ) : (
        <button onClick={() => setAdding(true)} className="px-3 py-1.5 text-xs border border-dashed border-line text-muted hover:text-ink">
          + Add property
        </button>
      )}
    </div>
  );
}
