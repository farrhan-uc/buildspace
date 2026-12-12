'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthCard } from '@/components/auth-card';
import { PhoneOtp, phoneAuthEnabled } from '@/components/community/phone-otp';
import EmailSignup from './email-signup';
import { useLanguage } from '@/components/language-provider';
import { getAuthPageHref, getToolDestination } from '@/lib/tool-return';

export default function SignupPage() {
  const next=getToolDestination(useSearchParams().get('next'));
  const {l,t}=useLanguage();
  if (!phoneAuthEnabled) return <EmailSignup />;
  const profile=next ? '/profile?next='+encodeURIComponent(next) : '/profile';
  return <main className="account-page">
    <AuthCard title={t('createAccount')} subtitle={l('Verify your mobile number to set up your builder profile.','बिल्डर प्रोफ़ाइल बनाने के लिए अपना मोबाइल नंबर सत्यापित करें।')}>
      <PhoneOtp mode="signup" onVerified={()=>window.location.assign(profile)}/>
      <p className="account-footer">{t('alreadyAccount')} <Link className="account-link" href={getAuthPageHref('/login',next)}>{t('signIn')}</Link></p>
    </AuthCard>
  </main>;
}
