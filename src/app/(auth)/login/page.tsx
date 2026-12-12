'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AuthCard } from '@/components/auth-card';
import { communityRequest } from '@/components/community/client';
import { PhoneOtp, phoneAuthEnabled } from '@/components/community/phone-otp';
import { useLanguage } from '@/components/language-provider';
import { authErrorKey, supabase } from '@/lib/supabase';
import { destinationLabel, getAuthPageHref, getPostLoginPath, getToolDestination } from '@/lib/tool-return';

export default function LoginPage() {
  const router = useRouter();
  const next = getToolDestination(useSearchParams().get('next'));
  const { t, l } = useLanguage();
  const tool = next && t(destinationLabel(next));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneLogin, setPhoneLogin] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (signInError) {
      setError(authErrorKey(signInError.message));
      return;
    }
    router.replace(getPostLoginPath(next));
    router.refresh();
  };

  async function finishPhoneLogin(user: User) {
    if (!user.email) {
      const result = await communityRequest<{ profile: object | null }>({ scope: 'profile', id: user.id });
      if (!result.profile) {
        window.location.assign(next ? '/profile?next=' + encodeURIComponent(next) : '/profile');
        return;
      }
    }
    window.location.assign(getPostLoginPath(next));
  }

  return (
    <main className="account-page">
      <AuthCard title={t('login')} subtitle={tool ? l(`Sign in to open ${tool}.`, `${tool} खोलने के लिए साइन इन करें।`) : t('loginSubtitle')}>
        {phoneAuthEnabled && <button type="button" className="account-link account-recovery" onClick={()=>setPhoneLogin(!phoneLogin)}>{phoneLogin?l('Sign in with email','ईमेल से साइन इन करें'):l('Sign in with phone','फ़ोन से साइन इन करें')}</button>}
        {phoneLogin ? <PhoneOtp mode="login" onVerified={finishPhoneLogin}/> : <><form className="account-fields" onSubmit={handleLogin}>
          <label>
            {t('email')}
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          <label>
            {t('password')}
            <input required minLength={8} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={l("Your password", "आपका पासवर्ड")} />
          </label>
          {error && <p className="account-error" role="alert">{t(error)}</p>}
          <button type="submit" className="account-submit" disabled={loading}>{loading ? l("Signing in…", "साइन इन हो रहा है…") : t('signIn')}</button>
        </form>
        <Link className="account-link account-recovery" href={getAuthPageHref('/forgot-password', next)}>{t('forgotPassword')}</Link>
        </>}
        <p className="account-footer">{l("New here?", "पहली बार आए हैं?")} <Link className="account-link" href={getAuthPageHref('/signup', next)}>{l("Create an account", "खाता बनाएँ")}</Link></p>
      </AuthCard>
    </main>
  );
}
