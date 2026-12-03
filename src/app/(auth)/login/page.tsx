'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/auth-card';
import { authErrorMessage, supabase } from '@/lib/supabase';
import { getAuthPageHref, getPostLoginPath, getToolDestination, toolDestinations } from '@/lib/tool-return';

export default function LoginPage() {
  const router = useRouter();
  const next = getToolDestination(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (signInError) {
      setError(authErrorMessage(signInError.message));
      return;
    }
    router.replace(getPostLoginPath(next));
    router.refresh();
  };

  return (
    <main className="account-page">
      <AuthCard title="Welcome back" subtitle={next ? `Sign in to open ${toolDestinations[next]}.` : 'Sign in to continue your estimate.'}>
        <form className="account-fields" onSubmit={handleLogin}>
          <label>
            Email
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          <label>
            Password
            <input required minLength={8} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" />
          </label>
          {error && <p className="account-error" role="alert">{error}</p>}
          <button type="submit" className="account-submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <Link className="account-link account-recovery" href={getAuthPageHref('/forgot-password', next)}>Forgot password?</Link>
        <p className="account-footer">New here? <Link className="account-link" href={getAuthPageHref('/signup', next)}>Create an account</Link></p>
      </AuthCard>
    </main>
  );
}
