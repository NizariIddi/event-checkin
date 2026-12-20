import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, adminSession } from '../api.js';
import { BackLink } from '../components/Navigation.jsx';
import Brand from '../components/Brand.jsx';

export default function AdminLogin() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (adminSession.get()) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await api.post('/admin/login', { email, password });
      adminSession.set(r.token);
      nav('/admin', { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="entry">
      <div className="w-full max-w-md">
        <form onSubmit={submit} className="entry-panel space-y-5">
          <div className="text-center"><Brand className="text-teal-dark" /><h1 className="mt-5 text-3xl font-bold tracking-tight">Admin sign in</h1></div>
          {error && <p className="rounded-md bg-bad-light p-2 text-center text-sm text-bad">{error}</p>}
          <div><label htmlFor="email" className="label">Email</label><input className="input" id="email" placeholder="you@example.com" autoComplete="username" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></div>
          <div><label htmlFor="password" className="label">Password</label><input className="input" id="password" autoComplete="current-password" placeholder="Enter your password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <button className="btn btn-primary w-full py-2.5" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="mt-4 text-center"><BackLink /></div>
      </div>
    </div>
  );
}
