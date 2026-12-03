'use client';

import { useLanguage } from '@/components/language-provider';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from './logo';

export function ClosingCta() {
  const { l, t } = useLanguage();
  return (
    <section className="home-container home-closing" aria-labelledby="closing-heading">
      <div>
        <h2 id="closing-heading">{l("Ready to plan your build?", "घर बनाने की योजना शुरू करें?")}</h2>
        <p>{l("Save your estimates and adjust them as quotes come in.", "अपने लागत अनुमान सहेजें और नई दरें मिलने पर उन्हें अपडेट करें।")}</p>
      </div>
      <Link href="/signup" className="home-button home-button-dark">
        {t('startProject')} <ArrowUpRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer className="home-container home-footer">
      <Link href="/" className="home-brand" aria-label={t('homeLink')}><Logo /></Link>
      <p>© {new Date().getFullYear()} BuildSpace</p>
      <Link href="/login">{t('signIn')}</Link>
    </footer>
  );
}
