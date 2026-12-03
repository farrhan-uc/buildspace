import { findPublishedSuppliers, publishedSupplierArea } from './supplier-directory';
import {
  supplierCategories, supplierDistanceKm, supplierMapsUrl, supplierRadiusKm,
  type Supplier, type SupplierArea, type SupplierCategory, type SupplierCoordinates, type SupplierLocation,
  type SupplierSearch, type SupplierSearchResult,
} from './suppliers';

const directoryAgent = 'BuildSpace Materials/1.0 (https://buildspace-three-eosin.vercel.app/suppliers)';
const fieldMask = [
  'id', 'displayName', 'formattedAddress', 'location', 'businessStatus',
  'nationalPhoneNumber', 'internationalPhoneNumber', 'rating', 'userRatingCount', 'attributions',
].map((field) => 'places.' + field).join(',');

type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  businessStatus?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  attributions?: { provider?: string; providerUri?: string }[];
};
type PhotonPlace = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    osm_type?: 'N' | 'W' | 'R';
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
  };
};

async function openMapLookup(path: 'api' | 'structured', params: URLSearchParams, revalidate: number) {
  const url = new URL(path, (process.env.SUPPLIER_PHOTON_URL || 'https://photon.komoot.io').replace(/\/?$/, '/'));
  url.search = params.toString();
  const response = await fetch(url, {
    headers: { 'User-Agent': directoryAgent, Accept: 'application/json' },
    next: { revalidate },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('OpenStreetMap lookup unavailable');
  const data = await response.json() as { features: PhotonPlace[] };
  return data.features;
}

function searchBounds({ lat, lng }: SupplierCoordinates) {
  const latitudeSpan = supplierRadiusKm / 110.5;
  const longitudeSpan = latitudeSpan / Math.cos(lat * Math.PI / 180);
  return {
    low: { latitude: lat - latitudeSpan, longitude: lng - longitudeSpan },
    high: { latitude: lat + latitudeSpan, longitude: lng + longitudeSpan },
  };
}

export async function resolveSupplierArea(location: SupplierLocation): Promise<SupplierArea | null> {
  if (typeof location.query !== 'string') {
    return { label: location.label ?? '', coordinates: { lat: location.lat, lng: location.lng } };
  }
  const { query } = location;
  const knownArea = publishedSupplierArea(query);
  if (knownArea) return knownArea;
  const isPin = /^\d{6}$/.test(query);
  const [match] = await openMapLookup(isPin ? 'structured' : 'api', new URLSearchParams({
    ...(isPin ? { postcode: query } : { q: query.toLowerCase() }),
    countrycode: 'IN',
    lang: 'en',
    limit: '1',
  }), 86400);
  if (!match) return null;
  const [lng, lat] = match.geometry.coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const { name, city, state, postcode } = match.properties;
  return {
    coordinates: { lat, lng },
    label: [...new Set([name, city, state, postcode].filter(Boolean))].join(', ') || query,
    query,
    geocoded: true,
  };
}

function safeWebUrl(value?: string) {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

async function googleSuppliers(area: SupplierArea, search: SupplierSearch, key: string): Promise<Supplier[]> {
  const material = supplierCategories.find(({ key: category }) => category === search.category) ?? supplierCategories[0];
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': fieldMask },
    body: JSON.stringify({
      textQuery: material.query,
      languageCode: search.locale,
      regionCode: 'IN',
      pageSize: 20,
      locationRestriction: { rectangle: searchBounds(area.coordinates) },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Google Places unavailable');
  const data = await response.json() as { places?: GooglePlace[] };
  return (data.places ?? []).flatMap((place): Supplier[] => {
    if (!place.id || !place.displayName?.text || !place.location ||
        place.businessStatus === 'CLOSED_PERMANENTLY' || place.businessStatus === 'CLOSED_TEMPORARILY') return [];
    const coordinates = { lat: place.location.latitude, lng: place.location.longitude };
    const distance = supplierDistanceKm(coordinates, area.coordinates);
    if (!Number.isFinite(distance) || distance > supplierRadiusKm) return [];
    return [{
      id: 'google:' + place.id,
      name: place.displayName.text,
      category: search.category,
      source: 'google-maps',
      sourceUrl: supplierMapsUrl(place.displayName.text + ' ' + (place.formattedAddress ?? ''), place.id),
      address: place.formattedAddress,
      phone: place.internationalPhoneNumber ?? place.nationalPhoneNumber,
      rating: place.rating,
      ratingCount: place.userRatingCount,
      distanceKm: distance,
      attributions: place.attributions?.flatMap(({ provider, providerUri }) =>
        provider ? [{ name: provider, url: safeWebUrl(providerUri) }] : []),
    }];
  });
}

const classifiedShops: Partial<Record<string, SupplierCategory>> = {
  hardware: 'hardware', doityourself: 'hardware', tools: 'hardware', paint: 'hardware',
  tiles: 'tiles', flooring: 'tiles', bathroom_furnishing: 'sanitary', plumbing: 'sanitary',
};

function classifyShop(shop: string, name: string): SupplierCategory {
  const description = name.toLowerCase();
  if (/ready.?mix|\brmc\b|aggregate|stone chips|crusher|गिट्टी/.test(description)) return 'aggregate';
  if (/\bsand\b|बजरी|रेत/.test(description)) return 'sand';
  if (/\bcement\b|सीमेंट/.test(description)) return 'cement';
  if (/\btmt\b|\bsteel\b|rebar|सरिया/.test(description)) return 'steel';
  if (/\btiles?\b|ceramic|marble|टाइल/.test(description)) return 'tiles';
  if (/sanitary|plumb|bathroom|सैनिटरी/.test(description)) return 'sanitary';
  return classifiedShops[shop] ?? 'all';
}

async function openMapSuppliers(area: SupplierArea, category: SupplierCategory): Promise<Supplier[]> {
  const center = { lat: Math.round(area.coordinates.lat * 100) / 100, lng: Math.round(area.coordinates.lng * 100) / 100 };
  const { low, high } = searchBounds(center);
  const bounds = [low.longitude, low.latitude, high.longitude, high.latitude].map((value) => value.toFixed(4));
  const shops = category === 'all'
    ? [...Object.keys(classifiedShops), 'trade', 'building_materials']
    : [...Object.keys(classifiedShops).filter((shop) => classifiedShops[shop] === category), 'trade', 'building_materials'];
  const places = await openMapLookup('api', new URLSearchParams({
    lat: String(center.lat), lon: String(center.lng), bbox: bounds.join(','),
    include: shops.map((shop) => 'osm.shop.' + shop).join(','),
    limit: '45',
    countrycode: 'IN',
  }), 1800);

  return places.flatMap(({ geometry, properties: place }): Supplier[] => {
    const types = { N: 'node', W: 'way', R: 'relation' };
    if (!place.name || !place.osm_id || !place.osm_type || !types[place.osm_type] || place.osm_key !== 'shop') return [];
    const [lng, lat] = geometry.coordinates;
    const distance = supplierDistanceKm(area.coordinates, { lat, lng });
    const matchedCategory = classifyShop(place.osm_value ?? '', place.name);
    if (!Number.isFinite(distance) || distance > supplierRadiusKm || (category !== 'all' && category !== matchedCategory)) return [];
    const street = [place.housenumber, place.street].filter(Boolean).join(' ');
    const address = [...new Set([street, place.district, place.city, place.postcode].filter(Boolean))].join(', ');
    const type = types[place.osm_type];
    return [{
      id: 'osm:' + type + ':' + place.osm_id,
      name: place.name,
      category: matchedCategory,
      source: 'openstreetmap',
      sourceUrl: 'https://www.openstreetmap.org/' + type + '/' + place.osm_id,
      address: address || undefined,
      distanceKm: distance,
    }];
  });
}

function rankSuppliers(list: Supplier[]) {
  const sorted = [...list].sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  const seen = new Set<string>();
  return sorted.filter((supplier) => {
    const key = supplier.name.trim().toLowerCase() + '|' + (supplier.address?.trim().toLowerCase() ?? supplier.distanceKm?.toFixed(1) ?? '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 24);
}

export async function findLocalSuppliers(area: SupplierArea, search: SupplierSearch): Promise<SupplierSearchResult> {
  const serverKey = process.env.GOOGLE_PLACES_SERVER_KEY?.trim();
  if (serverKey && serverKey !== 'your-google-places-server-key') {
    try {
      const suppliers = await googleSuppliers(area, search, serverKey);
      if (suppliers.length) return { area, suppliers: rankSuppliers(suppliers) };
    } catch {
      // The open directory remains available when Places is down or quota is exceeded.
    }
  }

  const published = findPublishedSuppliers(area, search.category);
  try {
    const open = await openMapSuppliers(area, search.category);
    return { area, suppliers: rankSuppliers([...open, ...published]) };
  } catch (error) {
    if (!published.length) throw error;
    return { area, suppliers: published, partial: true };
  }
}
