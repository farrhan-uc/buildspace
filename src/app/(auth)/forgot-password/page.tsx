'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { AuthCard } from '@/components/auth-card';
import { supabase } from '@/lib/supabase';
import { sendError } from '@/lib/recovery';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('link') === 'invalid') {
      setError('This link could not be verified. Request a fresh link and open it in this browser.');
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    setBusy(true);
    setError('');
    try {
      const result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: new URL('/auth/callback?next=/reset-password', window.location.origin).href,
      });
      if (result.error) setError(sendError(result.error.status));
      else setSent(true);
    } catch {
      setError(sendError());
    } finally {
      setBusy(false);
    }
  }

  return <main className="grid min-h-screen place-items-center px-4 py-12">
    <AuthCard title="Reset your password" subtitle="Open the email link in the browser where you requested it.">
      {sent ? <p role="status">If your account is eligible, check your inbox for a reset link.</p> :
        <form onSubmit={submit} className="grid gap-4">
          <label>Email<input required name="email" type="email" autoComplete="email" className="mt-2 w-full rounded-xl bg-slate-900 p-3 text-paper" /></label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="rounded-xl bg-brass p-3 font-medium text-slate-950">{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>}
      <Link href="/login" className="mt-4 inline-block py-2 text-brass">Back to sign in</Link>
    </AuthCard>
  </main>;
}
