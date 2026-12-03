'use client';

import { locales } from '@/lib/i18n';
import { useLanguage } from './language-provider';

export function LocaleToggle({ className }: { className: string }) {
  const { locale, setLocale, t } = useLanguage();
  return (
    <div className={className} role="group" aria-label={t('language')}>
      {locales.map((option) => (
        <button key={option} type="button" lang={option} onClick={() => setLocale(option)} aria-pressed={locale === option}>
          {option === 'en' ? 'English' : 'हिंदी'}
        </button>
      ))}
    </div>
  );
}
