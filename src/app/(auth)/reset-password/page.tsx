'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AuthCard } from '@/components/auth-card';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') ?? '');
    if (password !== fields.get('confirmation')) {
      setError('Enter the same new password in both fields.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { data, error: sessionError } = await supabase.auth.getUser();
      if (sessionError || !data.user) {
        setError('Your session has expired. Request a new reset link.');
        return;
      }
      const result = await supabase.auth.updateUser({ password });
      if (result.error) {
        setError('The password could not be updated. Check the password requirements or request a new link.');
        return;
      }
      form.reset();
      setDone(true);
    } catch {
      setError('Connection interrupted. Check your connection before trying again.');
    } finally {
      setBusy(false);
    }
  }
  return <main className="grid min-h-screen place-items-center px-4 py-12">
    <AuthCard title="Choose a new password" subtitle="Use at least eight characters.">
      {done ? <div><p role="status">Your password has been updated.</p><Link className="inline-block py-3 text-brass" href="/dashboard">Continue to dashboard</Link></div> :
        <form onSubmit={submit} className="grid gap-4">
          <label>New password<input className="mt-2 w-full rounded-xl bg-slate-900 p-3" required minLength={8} type="password" name="password" autoComplete="new-password" /></label>
          <label>Confirm new password<input className="mt-2 w-full rounded-xl bg-slate-900 p-3" required minLength={8} type="password" name="confirmation" autoComplete="new-password" /></label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="rounded-xl bg-brass p-3 font-medium text-slate-950">{busy ? 'Updating…' : 'Update password'}</button>
          <Link href="/forgot-password" className="py-2 text-brass">Request a new link</Link>
        </form>}
    </AuthCard>
  </main>;
}
