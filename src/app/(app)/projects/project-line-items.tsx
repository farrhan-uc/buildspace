'use client';

import { ChevronDown } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import type { LineItem } from '@/engine';

const names: Readonly<Record<string, string>> = {
  'site-clearing': 'साइट की सफ़ाई और निशानदेही',
  'site-earthwork': 'मिट्टी का काम और खुदाई',
  'footing-pcc': 'सादे कंक्रीट की परत',
  'footing-steel': 'फुटिंग की सरिया',
  'footing-formwork': 'फुटिंग की शटरिंग',
  'plinth-beam': 'प्लिंथ बीम और नमी-रोधी परत',
  'plinth-filling': 'भराई और दबाकर जमाना',
  'column-concrete': 'कॉलम और बीम का कंक्रीट',
  'column-steel': 'ढाँचे की सरिया',
  'slab-concrete': 'स्लैब का कंक्रीट',
  'slab-steel': 'स्लैब की सरिया',
  'masonry-bricks': 'ईंट या ब्लॉक की चिनाई',
  'masonry-mortar': 'चिनाई का मसाला और जोड़ भरना',
  'plaster-internal': 'अंदर का प्लास्टर',
  'plaster-external': 'बाहर का प्लास्टर',
  'floor-tiles': 'फ़र्श की टाइलें',
  'dado-wall': 'दीवार की टाइलें और स्कर्टिंग',
  'door-frames': 'दरवाज़े की चौखटें और पल्ले',
  windows: 'खिड़कियाँ और फिटिंग',
  'plumbing-pipes': 'सीपीवीसी पाइप और फिटिंग',
  'plumbing-fixtures': 'बाथरूम की फिटिंग और पानी की टंकी',
  'electrical-wiring': 'छिपी ताँबे की वायरिंग',
  'electrical-switchgear': 'स्विच, एमसीबी और डिस्ट्रीब्यूशन बोर्ड',
  'painting-putty': 'पुट्टी और प्राइमर',
  'painting-finish': 'अंदर और बाहर का पेंट',
  'misc-railings': 'रेलिंग, गेट और मुंडेर',
  'misc-waterproof': 'छत की वॉटरप्रूफिंग',
};
const units: Readonly<Record<string, string>> = {
  sqft: 'वर्ग फुट', cft: 'घन फुट', kg: 'किलो', nos: 'नग', bag: 'बैग', m: 'मीटर', set: 'सेट', litre: 'लीटर',
};
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function ProjectLineItems({ items }: { items: LineItem[] }) {
  const { l, locale } = useLanguage();
  return (
    <details className="mt-2 border-t border-white/10">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-brass [&::-webkit-details-marker]:hidden">
        {l('View line items', 'मदवार खर्च देखें')} <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <ul className="space-y-2 pb-1">
        {items.map((item) => {
          const unit = locale === 'hi' ? units[item.unit] ?? item.unit : item.unit;
          return (
            <li key={item.itemId} className="rounded-lg bg-slate-950/60 p-3 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-paper">{locale === 'hi' ? names[item.itemId] ?? item.name : item.name}</p>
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
