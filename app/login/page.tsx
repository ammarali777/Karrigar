'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PasswordField } from '@/components/password-field';

function responseError(value: unknown) {
  if (typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'string') {
    return value.error;
  }
  return undefined;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(responseError(result) || 'Login failed. Check your details and try again.');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Login could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container login-page">
      <div className="panel login-panel">
        <div className="eyebrow">Welcome back</div>
        <h1 className="login-heading">Log in to KAARIGAR</h1>
        <p className="muted">Access your jobs, offers and bookings.</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 18, marginTop: 24 }}>
          <div><label className="label" htmlFor="email">Email address</label><input className="field" id="email" value={email} onChange={event => setEmail(event.target.value)} type="email" autoComplete="email" required /></div>
          <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" minLength={1} maxLength={128} required />
          {error && <div role="alert" style={{ background: '#FEF3F2', color: '#B42318', padding: 12, borderRadius: 10 }}>{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="muted" style={{ fontSize: 14 }}>New to KAARIGAR? <Link href="/register" style={{ color: 'var(--teal)', fontWeight: 700 }}>Create an account</Link></p>
      </div>
    </main>
  );
}
