'use client';

import Link from 'next/link';
import { Logo } from './landing/logo';
import { useLanguage } from './language-provider';
import { LocaleToggle } from './locale-switcher';

export function AccountHeader() {
  const { t } = useLanguage();

  return (
    <header className="build-header build-header-account">
      <div className="build-header-inner">
        <Link href="/" className="build-header-brand" aria-label={t('homeLink')}><Logo /></Link>
        <LocaleToggle className="build-locale-toggle" />
      </div>
    </header>
  );
}
