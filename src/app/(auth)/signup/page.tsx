'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/auth-card';
import { authErrorMessage, supabase, type AuthRole } from '@/lib/supabase';
import { getAuthPageHref, getPostLoginPath, getToolDestination, toolDestinations, toolReturnCookie, toolReturnCookiePath } from '@/lib/tool-return';

const roles: AuthRole[] = ['Homeowner', 'Contractor', 'Builder', 'Engineer', 'Supplier'];

export default function SignupPage() {
  const next = getToolDestination(useSearchParams().get('next'));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AuthRole>('Homeowner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? window.location.origin + '/auth/callback',
        data: { name: name.trim(), role },
      },
    });
    setLoading(false);
    if (signUpError) {
      setError(authErrorMessage(signUpError.message, 'signup'));
      return;
    }
    if (data.session) {
      window.location.assign(getPostLoginPath(next));
      return;
    }
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${toolReturnCookie}=${next ?? ''}; Path=${toolReturnCookiePath}; Max-Age=${next ? 86400 : 0}; SameSite=Lax${secure}`;
    setSent(true);
  };

  if (sent) {
    return (
      <main className="account-page">
        <AuthCard title="Check your email" subtitle="We sent a confirmation link. Confirm your email, then sign in.">
          <Link href={getAuthPageHref('/login', next)} className="account-submit">Back to sign in</Link>
        </AuthCard>
      </main>
    );
  }

  return (
    <main className="account-page">
      <AuthCard title="Create your account" subtitle={next ? `Create an account to open ${toolDestinations[next]}.` : 'Save your project estimates in one place.'}>
        <form className="account-fields" onSubmit={handleSubmit}>
          <label>
            Name
            <input required maxLength={120} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
          </label>
          <label>
            Email
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          <label>
            I am a
            <select value={role} onChange={(event) => setRole(event.target.value as AuthRole)}>
              {roles.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Password
            <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
          </label>
          {error && <p className="account-error" role="alert">{error}</p>}
          <button type="submit" className="account-submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        </form>
        <p className="account-footer">Already registered? <Link className="account-link" href={getAuthPageHref('/login', next)}>Sign in</Link></p>
      </AuthCard>
    </main>
  );
}
