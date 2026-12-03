import { afterEach, describe, expect, it, vi } from 'vitest';
import { findPublishedSuppliers } from './supplier-directory';
import { findLocalSuppliers } from './supplier-search';
import { parseSupplierSearch } from './suppliers';

const kota = { label: 'Kota, Rajasthan', coordinates: { lat: 25.1737, lng: 75.8574 }, geocoded: true };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Materials location search', () => {
  it('accepts a Hindi PIN and rounds device coordinates before lookup', () => {
    expect(parseSupplierSearch({ location: { query: ' ३२४००९ ' }, category: 'cement', locale: 'hi' }))
      .toEqual({ location: { query: '324009' }, category: 'cement', locale: 'hi' });
    expect(parseSupplierSearch({ location: { lat: 25.17389, lng: 75.85312 }, category: 'all' })?.location)
      .toEqual({ lat: 25.17, lng: 75.85 });
    expect(parseSupplierSearch({ location: { lat: 51.5, lng: -.12 }, category: 'all' })).toBeNull();
  });

  it('does not substitute Kota businesses for an unrelated city or PIN', () => {
    expect(findPublishedSuppliers({ ...kota, query: '324009' }, 'cement').map(({ name }) => name)).toEqual(['Kota Buildmat']);
    expect(findPublishedSuppliers({ ...kota, query: '324001' }, 'cement')).toEqual([]);
    expect(findPublishedSuppliers({ label: 'Delhi', coordinates: { lat: 28.61, lng: 77.2 } }, 'all')).toEqual([]);
  });

  it('queries Google within the chosen area and excludes distant or closed vendors', async () => {
    vi.stubEnv('GOOGLE_PLACES_SERVER_KEY', 'places-test-key');
    const fetcher = vi.fn(async (_url: string, _options: RequestInit) => Response.json({ places: [
      { id: 'open', displayName: { text: 'Local steel shop' }, location: { latitude: 25.18, longitude: 75.85 } },
      { id: 'distant', displayName: { text: 'Out of town' }, location: { latitude: 26.91, longitude: 75.81 } },
      { id: 'closed', displayName: { text: 'Closed' }, location: { latitude: 25.18, longitude: 75.85 }, businessStatus: 'CLOSED_PERMANENTLY' },
    ] }));
    vi.stubGlobal('fetch', fetcher);

    const result = await findLocalSuppliers(kota, { location: { query: 'Kota' }, category: 'steel', locale: 'hi' });
    expect(result.suppliers.map(({ name, source }) => [name, source])).toEqual([['Local steel shop', 'google-maps']]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [endpoint, options] = fetcher.mock.calls[0];
    expect(endpoint).toBe('https://places.googleapis.com/v1/places:searchText');
    expect(options.cache).toBe('no-store');
    const request = JSON.parse(options.body as string);
    expect(request.languageCode).toBe('hi');
    expect(request.textQuery).toMatch(/TMT steel/);
    expect(request.locationRestriction.rectangle.low.longitude).toBeLessThan(kota.coordinates.lng);
    expect(request.locationRestriction.rectangle.high.longitude).toBeGreaterThan(kota.coordinates.lng);
  });

  it('uses nearby OpenStreetMap businesses when a Places key is absent', async () => {
    vi.stubEnv('GOOGLE_PLACES_SERVER_KEY', '');
    const delhi = { label: 'New Delhi, Delhi', coordinates: { lat: 28.61, lng: 77.21 }, geocoded: true };
    const fetcher = vi.fn(async (_url: URL) => Response.json({ features: [
      { geometry: { coordinates: [77.22, 28.63] }, properties: { name: 'Nearby hardware', osm_id: 12, osm_type: 'N', osm_key: 'shop', osm_value: 'hardware' } },
      { geometry: { coordinates: [75.85, 25.18] }, properties: { name: 'Out of area', osm_id: 13, osm_type: 'N', osm_key: 'shop', osm_value: 'hardware' } },
    ] }));
    vi.stubGlobal('fetch', fetcher);

    const result = await findLocalSuppliers(delhi, { location: { query: 'Delhi' }, category: 'hardware', locale: 'en' });
    expect(result.suppliers.map(({ name, source }) => [name, source])).toEqual([['Nearby hardware', 'openstreetmap']]);
    expect(fetcher.mock.calls[0][0].searchParams.get('include')).toContain('osm.shop.hardware');
  });
});
