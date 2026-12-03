'use client';

import { useLanguage } from '@/components/language-provider';
import { Plus } from 'lucide-react';
import { faqs } from './content';

export function Faq() {
  const { l, t } = useLanguage();
  return (
    <section id="faq" className="home-container home-faq" aria-labelledby="faq-heading">
      <div>
        <p className="home-eyebrow">{t('faq')}</p>
        <h2 id="faq-heading">{l("Good to", "काम की")} <em>{l("know.", "जानकारी।")}</em></h2>
      </div>
      <div>
        {faqs.map(({ q, a, hiQ, hiA }) => (
          <details key={q}>
            <summary>{l(q, hiQ)}<Plus size={20} aria-hidden="true" /></summary>
            <p>{l(a, hiA)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
