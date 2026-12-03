'use client';

import { ChevronDown } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { estimateItemName, estimateItemUnit } from '@/lib/estimate-language';
import type { LineItem } from '@/engine';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function ProjectLineItems({ items }: { items: LineItem[] }) {
  const { l, locale } = useLanguage();
  return (
    <details className="estimate-line-items mt-2 border-t border-white/10">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-brass [&::-webkit-details-marker]:hidden">
        {l('View line items', 'मदवार खर्च देखें')} <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <ul className="space-y-2 pb-1">
        {items.map((item) => {
          const unit = estimateItemUnit(item.unit, locale);
          return (
            <li key={item.itemId} className="rounded-lg bg-slate-950/60 p-3 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-paper">{estimateItemName(item, locale)}</p>
                <p className="font-semibold text-brass" aria-label={l(`Item total: ${currency.format(item.total)}`, `मद का कुल खर्च: ${currency.format(item.total)}`)}>{currency.format(item.total)}</p>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-slate-300">
                <div><dt>{l('Quantity', 'मात्रा')}</dt><dd>{quantity.format(item.quantity)} {unit}</dd></div>
                <div><dt>{l('Wastage', 'बर्बादी')}</dt><dd>{quantity.format(item.wastagePct)}%</dd></div>
                <div><dt>{l('Material cost', 'सामग्री का खर्च')}</dt><dd>{currency.format(item.materialCost)}</dd></div>
                <div><dt>{l('Labour cost', 'मज़दूरी का खर्च')}</dt><dd>{currency.format(item.labourCost)}</dd></div>
                <div><dt>{l('Material rate', 'सामग्री की दर')}</dt><dd>{currency.format(item.materialRate)} / {unit}</dd></div>
                <div><dt>{l('Labour rate', 'मज़दूरी की दर')}</dt><dd>{currency.format(item.labourRate)} / {unit}</dd></div>
              </dl>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
