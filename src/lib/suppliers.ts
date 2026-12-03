export const supplierRadiusKm = 15;

export const supplierCategories = [
  { key: 'all', label: 'All materials', hindi: 'सभी सामग्री', query: 'building material suppliers' },
  { key: 'cement', label: 'Cement', hindi: 'सीमेंट', query: 'cement dealers building supplies' },
  { key: 'steel', label: 'Steel', hindi: 'स्टील', query: 'TMT steel and rebar dealers' },
  { key: 'sand', label: 'Sand', hindi: 'रेत', query: 'construction sand suppliers' },
  { key: 'aggregate', label: 'Aggregate', hindi: 'गिट्टी', query: 'stone aggregate and ready mix concrete suppliers' },
  { key: 'tiles', label: 'Tiles', hindi: 'टाइलें', query: 'floor tile shops' },
  { key: 'sanitary', label: 'Bath & plumbing', hindi: 'सैनिटरी और प्लंबिंग', query: 'sanitaryware and plumbing supply shops' },
  { key: 'hardware', label: 'Hardware', hindi: 'हार्डवेयर', query: 'construction hardware stores' },
] as const;

export type SupplierCategory = (typeof supplierCategories)[number]['key'];
export type SupplierCoordinates = { lat: number; lng: number };
export type SupplierLocation = { query: string } | (SupplierCoordinates & { label?: string; query?: never });
export type SupplierSearch = { location: SupplierLocation; category: SupplierCategory; locale: 'en' | 'hi' };

export type SupplierArea = {
  label: string;
  coordinates: SupplierCoordinates;
  query?: string;
  geocoded?: boolean;
};

export type Supplier = {
  id: string;
  name: string;
  category: SupplierCategory;
  source: 'google-maps' | 'openstreetmap' | 'business';
  sourceUrl: string;
  address?: string;
  distanceKm?: number;
  phone?: string;
  rating?: number;
  ratingCount?: number;
  attributions?: { name: string; url?: string }[];
};

export type SupplierSearchResult = { area: SupplierArea; suppliers: Supplier[]; partial?: boolean };
export type SupplierSearchError = 'invalid' | 'unauthorized' | 'area-not-found' | 'unavailable';

export function supplierMapsUrl(query: string, placeId?: string) {
  const params = new URLSearchParams({ api: '1', query });
  if (placeId) params.set('query_place_id', placeId);
  return 'https://www.google.com/maps/search/?' + params;
}

export function supplierSearchOnMaps(category: SupplierCategory, location: SupplierLocation) {
  const term = supplierCategories.find(({ key }) => key === category)?.query ?? supplierCategories[0].query;
  const area = typeof location.query === 'string' ? location.query + ', India' : location.lat + ',' + location.lng;
  return supplierMapsUrl(term + ' near ' + area);
}

export function parseSupplierSearch(input: unknown): SupplierSearch | null {
  if (!input || typeof input !== 'object') return null;
  const { location, category, locale } = input as Partial<SupplierSearch>;
  const material = supplierCategories.find(({ key }) => key === category);
  if (!location || typeof location !== 'object' || !material) return null;
  if (typeof location.query === 'string') {
    const query = location.query.normalize('NFKC').trim().replace(/\s+/g, ' ').replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966));
    if (query.length < 2 || query.length > 90 || !/[\p{L}\p{N}]/u.test(query)) return null;
    return { location: { query }, category: material.key, locale: locale === 'hi' ? 'hi' : 'en' };
  }
  if (typeof location.lat !== 'number' || typeof location.lng !== 'number' ||
      !(location.lat >= 6.5 && location.lat <= 37.2 && location.lng >= 68 && location.lng <= 98)) return null;
  return {
    location: {
      lat: Math.round(location.lat * 100) / 100,
      lng: Math.round(location.lng * 100) / 100,
      label: typeof location.label === 'string' ? location.label.trim().slice(0, 130) : undefined,
    },
    category: material.key,
    locale: locale === 'hi' ? 'hi' : 'en',
  };
}

export function supplierDistanceKm(from: SupplierCoordinates, to: SupplierCoordinates) {
  const radians = Math.PI / 180;
  const lat = (to.lat - from.lat) * radians;
  const lng = (to.lng - from.lng) * radians;
  const arc = Math.sin(lat / 2) ** 2 + Math.cos(from.lat * radians) * Math.cos(to.lat * radians) * Math.sin(lng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(arc)));
}
