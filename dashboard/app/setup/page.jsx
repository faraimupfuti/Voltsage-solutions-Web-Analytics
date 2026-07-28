'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

export default function Setup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/auth/bootstrap', { method: 'POST', body: { email, password }, auth: false });
      setDone(true);
      setTimeout(() => router.push('/login'), 1200);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="font-display font-bold text-xl mb-2">Create admin account</h1>
        <p className="text-sm text-muted mb-6">This only works once — it locks itself after the first account is created.</p>
        {done ? (
          <p className="text-good text-sm">Account created. Redirecting to login…</p>
        ) : (
          <form onSubmit={handleSubmit} className="panel p-6 space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wide text-muted">Email</label>
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full bg-bg border border-line px-3 py-2 text-sm focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-muted">Password (min 8 chars)</label>
              <input
                type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full bg-bg border border-line px-3 py-2 text-sm focus:outline-none focus:border-accent"
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button type="submit" className="w-full bg-accent text-bg font-medium py-2 text-sm hover:opacity-90">
              Create account
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
