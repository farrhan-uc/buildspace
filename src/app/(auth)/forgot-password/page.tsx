'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/auth-card';
import { useLanguage } from '@/components/language-provider';
import { supabase } from '@/lib/supabase';
import { getAuthPageHref } from '@/lib/tool-return';

export default function ForgotPasswordPage() {
  const { t, l } = useLanguage();
  const loginHref = getAuthPageHref('/login', useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(false);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + '/auth/callback?next=/reset-password',
    });
    setLoading(false);
    if (resetError) setError(true);
    else setSent(true);
  };

  return (
    <main className="account-page">
      <AuthCard title={t('resetPassword')} subtitle={sent ? t('resetSent') : l("We will email you a secure reset link.", "हम पासवर्ड रीसेट करने का सुरक्षित लिंक ईमेल करेंगे।")}>
        {sent ? (
          <Link href={loginHref} className="account-submit">{l("Back to sign in", "साइन इन पर लौटें")}</Link>
        ) : (
          <>
            <form className="account-fields" onSubmit={submit}>
              <label>
                {t('email')}
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
              </label>
              {error && <p className="account-error" role="alert">{l("Unable to send reset email. Please try again.", "रीसेट ईमेल भेजा नहीं जा सका। फिर कोशिश करें।")}</p>}
              <button type="submit" className="account-submit" disabled={loading}>{loading ? l("Sending…", "भेज रहे हैं…") : t('sendReset')}</button>
            </form>
            <Link className="account-link account-recovery" href={loginHref}>{l("Back to sign in", "साइन इन पर लौटें")}</Link>
          </>
        )}
      </AuthCard>
    </main>
  );
}
