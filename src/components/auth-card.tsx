'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Logo } from './landing/logo';
import { useLanguage } from './language-provider';

const titleKeys: Record<string, string> = {
  'Welcome back': 'login',
  'Create your account': 'createAccount',
  'Reset your password': 'resetPassword',
};

export function AuthCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  const { t } = useLanguage();

  return (
    <div className="account-frame">
      <div className="account-form">
        <Link className="account-brand" href="/" aria-label="BuildSpace home"><Logo /></Link>
        <div className="account-heading">
          <h1>{titleKeys[title] ? t(titleKeys[title]) : title}</h1>
          {subtitle && <p>{subtitle === 'Sign in to continue your estimate.' ? t('loginSubtitle') : subtitle}</p>}
        </div>
        {children}
      </div>
      <div className="account-visual">
        <Image
          src="/images/buildspace/finishes.webp"
          alt=""
          fill
          sizes="(max-width: 760px) 1px, (max-width: 1200px) 48vw, 580px"
        />
      </div>
    </div>
  );
}
