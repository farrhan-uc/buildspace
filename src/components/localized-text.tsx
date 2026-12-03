'use client';

import { useLanguage } from './language-provider';

export function LocalizedText({ en, hi }: { en: string; hi: string }) {
  return useLanguage().l(en, hi);
}
