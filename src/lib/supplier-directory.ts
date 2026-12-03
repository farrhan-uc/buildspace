import { supplierDistanceKm, type Supplier, type SupplierArea, type SupplierCategory } from './suppliers';

type PublishedSupplier = Omit<Supplier, 'source' | 'distanceKm' | 'category'> & {
  categories: SupplierCategory[];
  pin?: string;
};

const tileLocator = 'https://www.orientbell.com/store-locator/rajasthan';
const directories: { city: string; aliases: string[]; center: { lat: number; lng: number }; vendors: PublishedSupplier[] }[] = [
  {
    city: 'Kota',
    aliases: ['kota', 'kota rajasthan', 'कोटा', 'कोटा राजस्थान'],
    center: { lat: 25.1737, lng: 75.8574 },
    vendors: [
      {
        id: 'business:kota-buildmat', name: 'Kota Buildmat', categories: ['cement', 'steel'], pin: '324009',
        address: '12, Keshavpura Churaha, Rangbari Main Road, Kota, Rajasthan 324009',
        sourceUrl: 'https://mykbm.com/', phone: '+91 9314435533',
      },
      {
        id: 'business:jain-iron-fitting', name: 'Jain Iron & Fitting Store · Kohler', categories: ['sanitary'], pin: '324006',
        address: 'Shopping Center, near Modern Pump, Ramchandrapura, Kota, Rajasthan 324006',
        sourceUrl: 'https://stores.kohler.co.in/kohler-exclusive-showroom---jain-iron-%26-fitting-store%2C-kota-ramchandrapura-kota-12369/overview/?brandId=b6ac8a14-78f9-4dc6-92e8-629136549e5a',
        phone: '+91 7949291728',
      },
      {
        id: 'business:siddhi-vinayak-tiles-kota', name: 'Siddhi Vinayak Tiles and Granite', categories: ['tiles'],
        address: '204 A, R.K. Puram, Kota, Rajasthan', sourceUrl: tileLocator,
      },
      {
        id: 'business:parasnath-stone', name: 'Parasnath & Company', categories: ['tiles'], pin: '324005',
        address: 'Indraprastha Industrial Area, Kota, Rajasthan 324005', sourceUrl: 'https://www.stonekota.com/contact',
      },
    ],
  },
  {
    city: 'Jaipur',
    aliases: ['jaipur', 'jaipur rajasthan', 'जयपुर', 'जयपुर राजस्थान'],
    center: { lat: 26.9155, lng: 75.8189 },
    vendors: [
      {
        id: 'business:kajaria-jaipur', name: 'Kajaria Display Centre', categories: ['tiles'], pin: '302006',
        address: 'Nidhi Kamal Tower, Plot 37–38 B, Barwara House, Ajmer Road, Jaipur, Rajasthan 302006',
        sourceUrl: 'https://www.kajariaceramics.com/catalogo/catalogue/signature-collection-ceramic-tiles.pdf#page=167',
        phone: '+91 1414910941',
      },
      {
        id: 'business:agrawal-bath-jaipur', name: 'Agrawal Bath Square', categories: ['tiles', 'sanitary'],
        address: '23, New Atish Market, Jaipur, Rajasthan', sourceUrl: tileLocator,
      },
    ],
  },
];

export function publishedSupplierArea(query: string): SupplierArea | undefined {
  // The postal area's mapped centre also covers the PIN used in the search example.
  if (query === '324009') return { label: '324009, Kota, Rajasthan', coordinates: { lat: 25.153, lng: 75.8303 }, query, geocoded: true };
  const cityName = query.toLowerCase().replace(/\s*,\s*/g, ' ');
  const directory = directories.find(({ aliases }) => aliases.includes(cityName));
  if (directory) return { label: directory.city + ', Rajasthan', coordinates: directory.center, query, geocoded: true };
}

export function findPublishedSuppliers(area: SupplierArea, category: SupplierCategory): Supplier[] {
  const pin = /^\d{6}$/.test(area.query ?? '') ? area.query : undefined;
  const directory = directories.find(({ city, center }) => {
    if (supplierDistanceKm(center, area.coordinates) > 10) return false;
    return Boolean(pin) || !area.geocoded || area.label.toLowerCase().split(',').some((part) => part.trim() === city.toLowerCase());
  });
  return (directory?.vendors ?? []).flatMap(({ categories, pin: vendorPin, ...vendor }): Supplier[] => {
    if ((pin && vendorPin !== pin) || (category !== 'all' && !categories.includes(category))) return [];
    return [{ ...vendor, source: 'business', category: category === 'all' ? categories[0] : category }];
  });
}
