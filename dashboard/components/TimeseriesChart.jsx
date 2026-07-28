'use client';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

function formatBucket(ts) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`.replace(/ 0:00$/, '');
}

export default function TimeseriesChart({ data }) {
  const chartData = (data || []).map((d) => ({
    label: formatBucket(d.bucket),
    Pageviews: Number(d.pageviews),
    Visitors: Number(d.visitors),
  }));

  return (
    <div className="panel p-4 h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F2B84B" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#F2B84B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#22262F" vertical={false} />
          <XAxis dataKey="label" stroke="#8A8F98" fontSize={11} tickLine={false} axisLine={{ stroke: '#22262F' }} />
          <YAxis stroke="#8A8F98" fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ background: '#12151C', border: '1px solid #22262F', fontSize: 12 }}
            labelStyle={{ color: '#8A8F98' }}
          />
          <Area type="monotone" dataKey="Pageviews" stroke="#F2B84B" fill="url(#pv)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
