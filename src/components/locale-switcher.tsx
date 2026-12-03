'use client';

import { locales } from '@/lib/i18n';
import { Languages } from 'lucide-react';
import { useLanguage } from './language-provider';

export function LocaleToggle({ className, label, icon = false }: { className: string; label?: string; icon?: boolean }) {
  const { locale, setLocale, t } = useLanguage();
  return (
    <div className={className} role="group" aria-label={label ?? t('language')}>
      {icon && <Languages size={18} aria-hidden="true" />}
      {locales.map((option) => (
        <button key={option} type="button" lang={option} onClick={() => setLocale(option)} aria-pressed={locale === option}>
          {option === 'en' ? 'English' : 'हिंदी'}
        </button>
      ))}
    </div>
  );
}

export function LocaleSwitcher() {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="text-xs uppercase tracking-[0.2em] text-brass">{t('language')}</div>
      <LocaleToggle className="build-locale-toggle build-locale-toggle-dark" />
    </div>
  );
}
