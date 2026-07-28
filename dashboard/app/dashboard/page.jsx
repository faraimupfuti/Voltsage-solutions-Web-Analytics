'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api, clearToken } from '../../lib/api';
import SiteSwitcher from '../../components/SiteSwitcher';
import RangeSelector from '../../components/RangeSelector';
import RealtimePulse from '../../components/RealtimePulse';
import StatCard from '../../components/StatCard';
import TimeseriesChart from '../../components/TimeseriesChart';
import TopList from '../../components/TopList';

function fmtSeconds(s) {
  const total = Math.round(Number(s) || 0);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}m ${sec}s`;
}

export default function Dashboard() {
  const router = useRouter();
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState(null);
  const [range, setRange] = useState('7d');
  const [overview, setOverview] = useState(null);
  const [pages, setPages] = useState([]);
  const [referrers, setReferrers] = useState([]);
  const [devices, setDevices] = useState(null);
  const [geo, setGeo] = useState([]);
  const [showSnippet, setShowSnippet] = useState(false);

  useEffect(() => {
    api('/api/sites').then((data) => {
      setSites(data);
      if (data.length > 0) setSiteId(data[0].id);
    }).catch(() => router.push('/login'));
  }, [router]);

  const load = useCallback(async () => {
    if (!siteId) return;
    const [ov, pg, ref, dev, geoData] = await Promise.all([
      api(`/api/stats/${siteId}/overview?range=${range}`),
      api(`/api/stats/${siteId}/pages?range=${range}`),
      api(`/api/stats/${siteId}/referrers?range=${range}`),
      api(`/api/stats/${siteId}/devices?range=${range}`),
      api(`/api/stats/${siteId}/geo?range=${range}`),
    ]);
    setOverview(ov);
    setPages(pg);
    setReferrers(ref);
    setDevices(dev);
    setGeo(geoData);
  }, [siteId, range]);

  useEffect(() => { load(); }, [load]);

  const activeSite = sites.find((s) => s.id === siteId);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <h1 className="font-display font-bold text-lg">Panel</h1>
        </div>
        <div className="flex items-center gap-3">
          <RealtimePulse siteId={siteId} />
          <button
            onClick={() => { clearToken(); router.push('/login'); }}
            className="text-xs text-muted hover:text-ink"
          >
            Sign out
          </button>
        </div>
      </div>

      <SiteSwitcher
        sites={sites}
        activeSiteId={siteId}
        onSelect={setSiteId}
        onSiteAdded={(s) => { setSites([...sites, s]); setSiteId(s.id); }}
      />

      {activeSite && (
        <div className="mb-6">
          <button onClick={() => setShowSnippet(!showSnippet)} className="text-xs text-accent">
            {showSnippet ? 'Hide' : 'Show'} install snippet
          </button>
          {showSnippet && (
            <pre className="panel p-3 mt-2 text-xs overflow-x-auto text-muted">
{`<script defer src="${process.env.NEXT_PUBLIC_API_URL}/tracker.js" data-site="${activeSite.site_key}"></script>`}
            </pre>
          )}
        </div>
      )}

      {!siteId && (
        <p className="text-sm text-muted">Add a property above to start tracking.</p>
      )}

      {siteId && overview && (
        <>
          <div className="flex justify-end mb-4">
            <RangeSelector value={range} onChange={setRange} />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            <StatCard label="Pageviews" value={Number(overview.pageviews).toLocaleString()} />
            <StatCard label="Unique visitors" value={Number(overview.unique_visitors).toLocaleString()} />
            <StatCard label="Sessions" value={Number(overview.sessions).toLocaleString()} />
            <StatCard label="Bounce rate" value={`${Math.round(overview.bounce_rate * 100)}%`} />
            <StatCard label="Avg. session" value={fmtSeconds(overview.avg_session_seconds)} />
          </div>

          <div className="mb-4">
            <TimeseriesChart data={overview.timeseries} />
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <TopList title="Top pages" rows={pages} labelKey="page_path" valueKey="views" />
            <TopList title="Referrers" rows={referrers} labelKey="source" valueKey="sessions" />
          </div>

          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <TopList title="Country" rows={geo} labelKey="country" valueKey="visitors" />
            <TopList title="Browser" rows={devices?.browser || []} labelKey="name" valueKey="visitors" />
            <TopList title="Device" rows={devices?.deviceType || []} labelKey="name" valueKey="visitors" />
          </div>
        </>
      )}
    </div>
  );
}
