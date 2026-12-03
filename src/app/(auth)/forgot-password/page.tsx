'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/auth-card';
import { supabase } from '@/lib/supabase';
import { getAuthPageHref } from '@/lib/tool-return';

export default function ForgotPasswordPage() {
  const loginHref = getAuthPageHref('/login', useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + '/auth/callback?next=/reset-password',
    });
    setLoading(false);
    if (resetError) setError('Unable to send reset email. Please try again.');
    else setSent(true);
  };

  return (
    <main className="account-page">
      <AuthCard title="Reset your password" subtitle={sent ? 'Check your inbox for the reset link.' : 'We will email you a secure reset link.'}>
        {sent ? (
          <Link href={loginHref} className="account-submit">Back to sign in</Link>
        ) : (
          <>
            <form className="account-fields" onSubmit={submit}>
              <label>
                Email
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
              </label>
              {error && <p className="account-error" role="alert">{error}</p>}
              <button type="submit" className="account-submit" disabled={loading}>{loading ? 'Sending…' : 'Send reset link'}</button>
            </form>
            <Link className="account-link account-recovery" href={loginHref}>Back to sign in</Link>
          </>
        )}
      </AuthCard>
    </main>
  );
}
