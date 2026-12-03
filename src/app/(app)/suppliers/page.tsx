'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Bookmark, LocateFixed, MapPin, Phone, Search, Star, Store } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import {
  supplierCategories, supplierMapsUrl, supplierRadiusKm, supplierSearchOnMaps,
  type Supplier, type SupplierCategory, type SupplierLocation, type SupplierSearchError, type SupplierSearchResult,
} from '@/lib/suppliers';
import { getAuthPageHref } from '@/lib/tool-return';
import '../../home.css';
import './materials.css';

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: SupplierSearchError }
  | { status: 'done'; result: SupplierSearchResult };

function phoneHref(phone?: string) {
  const number = phone?.split(';')[0].trim().replace(/[^+\d]/g, '');
  return number && /^\+?\d{7,15}$/.test(number) ? 'tel:' + number : undefined;
}

export default function MaterialsPage() {
  const { l, locale } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SupplierCategory>('all');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<SupplierLocation>();
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const activeRequest = useRef<AbortController>();
  const geoAttempt = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    activeRequest.current?.abort();
    geoAttempt.current++;
  }, []);

  async function searchVendors(location: SupplierLocation, material = category) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setSelectedLocation(location);
    setState({ status: 'loading' });
    try {
      const response = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location, category: material, locale }),
        signal: controller.signal,
        cache: 'no-store',
      });
      const payload = await response.json();
      if (controller.signal.aborted) return;
      setState(response.ok
        ? { status: 'done', result: payload as SupplierSearchResult }
        : { status: 'error', error: payload.error ?? 'unavailable' });
    } catch {
      if (!controller.signal.aborted) setState({ status: 'error', error: 'unavailable' });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const area = query.trim();
    if (area.length < 2) {
      input.current?.focus();
      return;
    }
    geoAttempt.current++;
    setLocating(false);
    setLocationError(false);
    void searchVendors({ query: area });
  }

  function useCurrentLocation() {
    setLocationError(false);
    if (!navigator.geolocation) {
      setLocationError(true);
      input.current?.focus();
      return;
    }
    const requestId = ++geoAttempt.current;
    setLocating(true);
    navigator.geolocation.getCurrentPosition((position) => {
      if (geoAttempt.current !== requestId) return;
      setLocating(false);
      setQuery('');
      const { latitude, longitude } = position.coords;
      void searchVendors({ lat: Math.round(latitude * 100) / 100, lng: Math.round(longitude * 100) / 100 });
    }, () => {
      if (geoAttempt.current !== requestId) return;
      setLocating(false);
      setLocationError(true);
      input.current?.focus();
    }, { maximumAge: 120000, timeout: 9000 });
  }

  function selectCategory(next: SupplierCategory) {
    if (next === category) return;
    geoAttempt.current++;
    setLocating(false);
    setCategory(next);
    if (selectedLocation) void searchVendors(selectedLocation, next);
  }

  const result = state.status === 'done' ? state.result : undefined;
  const vendors = result?.suppliers ?? [];
  const hasGoogle = vendors.some(({ source }) => source === 'google-maps');
  const showOsm = result?.area.geocoded || vendors.some(({ source }) => source === 'openstreetmap');
  const areaLabel = result?.area.label || (selectedLocation && 'query' in selectedLocation ? selectedLocation.query : l('Current location', 'मौजूदा लोकेशन'));
  const listingCount = l(vendors.length === 1 ? '1 listing' : vendors.length + ' listings', vendors.length + ' लिस्टिंग');
  const mapSearch = selectedLocation && supplierSearchOnMaps(category, selectedLocation);
  const locationHint = l('Choose an area in India to find local suppliers.', 'स्थानीय सप्लायर खोजने के लिए भारत में कोई इलाका चुनें।');
  const errorText: Record<SupplierSearchError, string> = {
    invalid: l('Enter an Indian city, locality or a valid PIN code.', 'भारत का शहर, इलाका या सही पिन कोड दर्ज करें।'),
    unauthorized: l('Sign in again to continue your search.', 'खोज जारी रखने के लिए फिर से साइन इन करें।'),
    'area-not-found': l('We couldn’t find that area. Try the city with its state or a nearby PIN code.', 'वह इलाका नहीं मिला। शहर के साथ राज्य का नाम या नज़दीकी पिन कोड डालें।'),
    unavailable: l('The directory is temporarily unavailable. Try again or continue your search in Google Maps.', 'डायरेक्टरी अभी उपलब्ध नहीं है। फिर कोशिश करें या Google Maps पर खोजें।'),
  };

  function renderVendor(vendor: Supplier) {
    const material = supplierCategories.find(({ key }) => key === vendor.category);
    const phone = phoneHref(vendor.phone);
    const isSaved = saved.has(vendor.id);
    return (
      <li key={vendor.id} className="materials-card">
        <article>
          <div className="materials-card-top">
            <span className="materials-store-icon"><Store size={20} aria-hidden="true" /></span>
            <div className="materials-card-meta">
              <span>{vendor.category === 'all' ? l('Building materials', 'निर्माण सामग्री') : locale === 'hi' ? material?.hindi : material?.label}</span>
              {vendor.distanceKm != null && <span>{new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { maximumFractionDigits: 1 }).format(vendor.distanceKm)} {l('km away', 'किमी दूर')}</span>}
            </div>
            <button
              type="button"
              className="materials-bookmark"
              aria-label={l('Bookmark ' + vendor.name, vendor.name + ' बुकमार्क करें')}
              aria-pressed={isSaved}
              onClick={() => setSaved((previous) => {
                const next = new Set(previous);
                if (next.has(vendor.id)) next.delete(vendor.id);
                else next.add(vendor.id);
                return next;
              })}
            ><Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" /></button>
          </div>
          <h3 dir="auto">{vendor.name}</h3>
          {vendor.address && <p className="materials-card-address" dir="auto"><MapPin size={16} aria-hidden="true" />{vendor.address}</p>}
          {vendor.rating != null && <p className="materials-rating"><Star size={15} aria-hidden="true" />{vendor.rating} / 5 {vendor.ratingCount != null && <span>({vendor.ratingCount.toLocaleString('en-IN')})</span>}</p>}
          <div className="materials-card-actions">
            {phone && <a href={phone}><Phone size={15} aria-hidden="true" />{l('Call', 'कॉल करें')}</a>}
            <a href={vendor.sourceUrl} target="_blank" rel="noreferrer">
              {vendor.source === 'google-maps' ? l('Open in Google Maps', 'Google Maps पर खोलें')
                : vendor.source === 'openstreetmap' ? l('Open listing', 'लिस्टिंग खोलें') : l('Business source', 'व्यवसाय का स्रोत')}
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            {vendor.source === 'business' && <a href={supplierMapsUrl(vendor.name + ' ' + (vendor.address ?? ''))} target="_blank" rel="noreferrer">{l('Map', 'मैप')} <ArrowUpRight size={15} aria-hidden="true" /></a>}
          </div>
          {vendor.attributions?.map(({ name, url }) => <p className="materials-attribution" key={name + url}>{url ? <a href={url} target="_blank" rel="noreferrer">{name}</a> : name}</p>)}
        </article>
      </li>
    );
  }

  return (
    <div className="buildspace-home materials-page">
      <div className="home-container materials-container">
        <header className="materials-intro">
          <div className="materials-intro-copy">
            <p className="materials-kicker">{l('BuildSpace Materials', 'बिल्डस्पेस सामग्री')}</p>
            <h1>{l('Find materials', 'सामग्री खोजें')} <em>{l('near you.', 'अपने आस-पास।')}</em></h1>
            <p>{l('Find local dealers for cement, steel, tiles and other construction supplies.', 'सीमेंट, स्टील, टाइल और दूसरी निर्माण सामग्री के स्थानीय विक्रेता खोजें।')}</p>
            <form className="materials-search" onSubmit={submit} aria-label={l('Find suppliers by location', 'इलाके के अनुसार सप्लायर खोजें')}>
              <label htmlFor="materials-location">{l('City, locality or PIN code', 'शहर, इलाका या पिन कोड')}</label>
              <div className="materials-search-row">
                <div className="materials-input">
                  <MapPin size={19} aria-hidden="true" />
                  <input id="materials-location" ref={input} value={query} onChange={(event) => setQuery(event.target.value)}
                    placeholder={l('e.g. Kota, Rajasthan or 324009', 'जैसे कोटा, राजस्थान या 324009')} type="search"
                    minLength={2} maxLength={90} required autoComplete="off" />
                </div>
                <button type="submit" className="home-button home-button-accent"><Search size={16} aria-hidden="true" />{l('Find vendors', 'विक्रेता खोजें')}</button>
              </div>
              <button type="button" className="materials-location-button" onClick={useCurrentLocation} disabled={locating}>
                <LocateFixed size={17} aria-hidden="true" />{locating ? l('Finding your location…', 'लोकेशन ढूँढ रहे हैं…') : l('Use my location', 'मेरी लोकेशन इस्तेमाल करें')}
              </button>
              {locationError && <p role="alert" className="materials-location-error">{l('Location access was unavailable. Enter your city or PIN code above.', 'लोकेशन नहीं मिल सकी। ऊपर शहर या पिन कोड दर्ज करें।')}</p>}
            </form>
          </div>
          <div className="materials-hero-image">
            <Image src="/images/buildspace/structure.webp" alt="" fill priority sizes="(max-width: 760px) 90vw, 40vw" />
          </div>
        </header>

        <section className="materials-results" aria-labelledby="materials-results-heading" aria-busy={state.status === 'loading'}>
          <div className="materials-results-heading">
            <div>
              <h2 id="materials-results-heading">{l('Local vendors', 'स्थानीय विक्रेता')}</h2>
              <p aria-live="polite">{state.status === 'loading' ? l('Searching this area…', 'इस इलाके में खोज रहे हैं…')
                : result ? listingCount + ' · ' + areaLabel : locationHint}</p>
            </div>
            {mapSearch && <a className="materials-map-link" href={mapSearch} target="_blank" rel="noreferrer">{l('Search on Google Maps', 'Google Maps पर खोजें')} <ArrowUpRight size={16} aria-hidden="true" /></a>}
          </div>
          <div className="materials-filters" role="group" aria-label={l('Material category', 'सामग्री की श्रेणी')}>
            {supplierCategories.map(({ key, label, hindi }) => (
              <button key={key} type="button" aria-pressed={category === key} onClick={() => selectCategory(key)}>{locale === 'hi' ? hindi : label}</button>
            ))}
          </div>

          {state.status === 'idle' && <div className="materials-feedback"><MapPin size={24} aria-hidden="true" /><p>{l('Enter your location to see nearby shops.', 'आस-पास की दुकानें देखने के लिए लोकेशन दर्ज करें।')}</p></div>}
          {state.status === 'loading' && <div className="materials-feedback" role="status"><Search size={24} aria-hidden="true" /><p>{l('Looking for vendors within ' + supplierRadiusKm + ' km…', supplierRadiusKm + ' किमी के दायरे में विक्रेता ढूँढ रहे हैं…')}</p></div>}
          {state.status === 'error' && (
            <div className="materials-feedback">
              <MapPin size={24} aria-hidden="true" /><p role="alert">{errorText[state.error] ?? errorText.unavailable}</p>
              {state.error === 'unauthorized'
                ? <Link href={getAuthPageHref('/login', '/suppliers')} className="materials-map-link">{l('Sign in', 'साइन इन करें')}</Link>
                : state.error === 'unavailable' && selectedLocation && <button type="button" className="materials-map-link" onClick={() => searchVendors(selectedLocation)}>{l('Try again', 'फिर कोशिश करें')}</button>}
            </div>
          )}
          {result && (vendors.length ? (
            <>
              {hasGoogle && <p className="materials-google" translate="no"><Image src="/images/google-maps-attribution.svg" alt="Google Maps" width={98} height={18} unoptimized /></p>}
              {result.partial && <p className="materials-partial">{l('Showing local business listings while the map search reconnects.', 'मैप खोज दोबारा उपलब्ध होने तक स्थानीय व्यवसायों की लिस्टिंग दिख रही है।')}</p>}
              <ul className="materials-grid">{vendors.map(renderVendor)}</ul>
            </>
          ) : (
            <div className="materials-feedback"><Store size={24} aria-hidden="true" /><p>{l('No listings found for this material in this area. Choose another material or try a nearby locality.', 'इस इलाके में इस सामग्री की लिस्टिंग नहीं मिली। दूसरी सामग्री चुनें या पास के इलाके में खोजें।')}</p></div>
          ))}
          <div className="materials-footer">
            {showOsm && <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}
            <Link href="/materials-policy">{l('Location & listing sources', 'लोकेशन और लिस्टिंग के स्रोत')}</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
