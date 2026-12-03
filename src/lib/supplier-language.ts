import type { SupplierCategory } from './suppliers';

export const hindiSupplierCategories = {
  all: 'सभी सप्लायर',
  cement: 'सीमेंट',
  steel: 'स्टील',
  sand: 'रेत',
  aggregate: 'गिट्टी',
  tiles: 'टाइलें',
  sanitary: 'सैनिटरी सामान',
  hardware: 'हार्डवेयर',
} satisfies Record<SupplierCategory | 'all', string>;

const hindiSupplierTags: Readonly<Record<string, string>> = {
  'OPC 43': 'ओपीसी 43', 'Bulk rate': 'थोक दर', Dispatch: 'माल भेजने की सुविधा',
  TMT: 'टीएमटी', Cutting: 'कटाई', Delivery: 'डिलीवरी', 'River sand': 'नदी की रेत', 'Mason mix': 'चिनाई का मिश्रण',
  '20mm': '20 मिमी', RMC: 'तैयार कंक्रीट', 'Mix design': 'मिश्रण का अनुपात',
  Ceramic: 'सिरेमिक', Vitrified: 'विट्रिफ़ाइड', Dado: 'दीवार की टाइलें', Toilets: 'टॉयलेट', Faucets: 'नल', Pipes: 'पाइप',
  'Door fittings': 'दरवाज़े की फिटिंग', Locks: 'ताले', Fasteners: 'फ़ास्टनर',
};

const hindiPriceUnits = { bag: 'बैग', kg: 'किलो', cft: 'घन फुट', sqft: 'वर्ग फुट', set: 'सेट' };

export function supplierTagInHindi(tag: string) {
  return Object.hasOwn(hindiSupplierTags, tag) ? hindiSupplierTags[tag] : tag;
}

export function supplierPriceInHindi(price: string) {
  return price.replace(/(\/\s*)(bag|kg|cft|sqft|set)$/i, (_, slash: string, unit: string) => slash + hindiPriceUnits[unit.toLowerCase() as keyof typeof hindiPriceUnits]);
}
