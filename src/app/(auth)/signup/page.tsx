'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from '@/components/auth-card';
import { useLanguage } from '@/components/language-provider';
import { authErrorKey, supabase, type AuthRole } from '@/lib/supabase';
import { getAuthPageHref, getPostLoginPath, getToolDestination, toolReturnCookie, toolReturnCookiePath } from '@/lib/tool-return';

const roles: AuthRole[] = ['Homeowner', 'Contractor', 'Builder', 'Engineer', 'Supplier'];

export default function SignupPage() {
  const next = getToolDestination(useSearchParams().get('next'));
  const { t, l } = useLanguage();
  const tool = next && t(next === '/suppliers' ? 'materials' : 'serviceProviders');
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
      setError(authErrorKey(signUpError.message, 'signup'));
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
        <AuthCard title={l("Check your email", "अपना ईमेल देखें")} subtitle={l("We sent a confirmation link. Confirm your email, then sign in.", "हमने पुष्टि का लिंक भेजा है। ईमेल की पुष्टि करके साइन इन करें।")}>
          <Link href={getAuthPageHref('/login', next)} className="account-submit">{l("Back to sign in", "साइन इन पर लौटें")}</Link>
        </AuthCard>
      </main>
    );
  }

  return (
    <main className="account-page">
      <AuthCard title={t('createAccount')} subtitle={tool ? l(`Create an account to open ${tool}.`, `${tool} खोलने के लिए खाता बनाएँ।`) : l('Save your project estimates in one place.', 'अपने प्रोजेक्ट के लागत अनुमान एक जगह सहेजें।')}>
        <form className="account-fields" onSubmit={handleSubmit}>
          <label>
            {l("Name", "नाम")}
            <input required maxLength={120} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder={l("Your name", "आपका नाम")} />
          </label>
          <label>
            {t('email')}
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          <label>
            {l("I am a", "मेरी भूमिका")}
            <select value={role} onChange={(event) => setRole(event.target.value as AuthRole)}>
              {roles.map((item) => <option key={item} value={item}>{t(item.toLowerCase())}</option>)}
            </select>
          </label>
          <label>
            {t('password')}
            <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={l("At least 8 characters", "कम से कम 8 अक्षर")} />
          </label>
          {error && <p className="account-error" role="alert">{t(error)}</p>}
          <button type="submit" className="account-submit" disabled={loading}>{loading ? l("Creating account…", "खाता बन रहा है…") : t('createAccount')}</button>
        </form>
        <p className="account-footer">{l("Already registered?", "पहले से खाता है?")} <Link className="account-link" href={getAuthPageHref('/login', next)}>{t('signIn')}</Link></p>
      </AuthCard>
    </main>
  );
}
