import type { StageKey } from '@/components/landing/content';
import { hindiStages } from '@/components/landing/stage-translations';
import type { BillOfMaterials, LineItem, ProjectSettings, StageResult } from '@/engine';
import type { Locale } from './i18n';

export function estimateStageName(stage: StageResult, locale: Locale) {
  return locale === 'hi' && Object.hasOwn(hindiStages, stage.stageKey)
    ? hindiStages[stage.stageKey as StageKey].label
    : stage.name;
}

export const hindiBillUnits = {
  cementBags: 'सीमेंट (बैग)',
  steelKg: 'स्टील (किलो)',
  sandCft: 'रेत (घन फुट)',
  aggregateCft: 'गिट्टी (घन फुट)',
  bricksNos: 'ईंटें (संख्या)',
} satisfies Record<keyof BillOfMaterials, string>;

export const hindiModifiers = {
  gstPercent: 'जीएसटी',
  contractorProfitPercent: 'ठेकेदार का मुनाफ़ा',
  contingencyPercent: 'आकस्मिक खर्च',
  rateVolatility: 'दर में उतार-चढ़ाव',
} satisfies Record<keyof ProjectSettings, string>;

export const hindiVolatility = {
  stable: 'स्थिर',
  moderate: 'मध्यम',
  high: 'अधिक',
} satisfies Record<ProjectSettings['rateVolatility'], string>;

const hindiItems: Readonly<Record<string, string>> = {
  'site-clearing': 'साइट की सफ़ाई और निशानदेही',
  'site-earthwork': 'मिट्टी का काम और खुदाई',
  'footing-pcc': 'सादे कंक्रीट की परत',
  'footing-rcc': 'फुटिंग का कंक्रीट',
  'footing-steel': 'फुटिंग की सरिया',
  'footing-formwork': 'फुटिंग की शटरिंग',
  'plinth-beam': 'प्लिंथ बीम और नमी-रोधी परत',
  'plinth-filling': 'भराई और दबाकर जमाना',
  'column-concrete': 'कॉलम और बीम का कंक्रीट',
  'column-steel': 'ढाँचे की सरिया',
  'column-formwork': 'कॉलम और बीम की शटरिंग',
  'slab-concrete': 'स्लैब का कंक्रीट',
  'slab-steel': 'स्लैब की सरिया',
  'slab-formwork': 'स्लैब की शटरिंग और सपोर्ट',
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
  'painting-finish': 'अंदर का पेंट',
  'painting-exterior': 'बाहर का पेंट',
  'misc-railings': 'रेलिंग, गेट और मुंडेर',
  'misc-waterproof': 'छत की वॉटरप्रूफिंग',
};
const hindiLineUnits: Readonly<Record<string, string>> = {
  sqft: 'वर्ग फुट', cft: 'घन फुट', kg: 'किलो', nos: 'नग', bag: 'बैग', m: 'मीटर', set: 'सेट', litre: 'लीटर',
};

export function estimateItemName(item: LineItem, locale: Locale) {
  return locale === 'hi' ? hindiItems[item.itemId] ?? item.name : item.name;
}

export function estimateItemUnit(unit: string, locale: Locale) {
  return locale === 'hi' ? hindiLineUnits[unit] ?? unit : unit;
}
