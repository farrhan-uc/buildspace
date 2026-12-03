'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '@/components/language-provider';
import { hindiSupplierCategories, supplierPriceInHindi, supplierTagInHindi } from '@/lib/supplier-language';
import { supplierCategories, type Supplier } from '@/lib/suppliers';

export default function SupplierPage() {
  const { l, t, locale } = useLanguage();
  const [category, setCategory] = useState('all');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [location, setLocation] = useState({ lat: 25.1828, lng: 75.8525 });
  const [lookup, setLookup] = useState<'loading' | 'fallback' | 'live' | 'unavailable'>('loading');
  const [locationStatus, setLocationStatus] = useState<'gps' | 'blocked'>();
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const response = await fetch(`/api/suppliers?category=${category}`);
        const payload = await response.json();
        setSuppliers(payload.suppliers ?? []);
        setLookup(payload.source === 'mock-safe-fallback' ? 'fallback' : 'live');
      } catch {
        setSuppliers([]);
        setLookup('unavailable');
      }
    };

    fetchSuppliers();
  }, [category]);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => setLocation({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => setLocation({ lat: 25.1828, lng: 75.8525 }),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  const activeSuppliers = useMemo(() => suppliers.length > 0 ? suppliers : [], [suppliers]);

  const lookupLabels = {
    loading: l("Finding suppliers…", "सप्लायर खोज रहे हैं…"),
    fallback: l("Showing sample suppliers", "उदाहरण के सप्लायर दिख रहे हैं"),
    live: l("Live lookup connected", "लाइव खोज चालू है"),
    unavailable: l("Supplier search unavailable", "सप्लायर खोज उपलब्ध नहीं है"),
  };
  const locationLabels = {
    gps: l("Using your current GPS location", "आपकी मौजूदा GPS लोकेशन इस्तेमाल हो रही है"),
    blocked: l("Location blocked. Using Kota.", "लोकेशन की अनुमति नहीं मिली। कोटा चुना गया है।"),
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-brass">{t('supplierDiscovery')}</div>
          <h1 className="mt-3 text-4xl font-semibold text-paper">{l("Nearby material partners", "आस-पास के निर्माण सामग्री सप्लायर")}</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            if ('geolocation' in navigator) {
              navigator.geolocation.getCurrentPosition(
                (position) => {
                  setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
                  setLocationStatus('gps');
                },
                () => setLocationStatus('blocked'),
              );
            }
          }}
          className="rounded-full bg-brass px-5 py-3 font-medium text-slate-950"
        >
          {l("Use my location", "मेरी लोकेशन इस्तेमाल करें")}
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        {supplierCategories.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key)}
            aria-pressed={category === key}
            className={`rounded-full px-4 py-2 text-sm transition ${
              category === key ? 'bg-brass text-slate-950' : 'border border-white/10 bg-white/5 text-slate-200 hover:border-brass/40'
            }`}
          >
            {locale === 'hi' ? hindiSupplierCategories[key] : label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_1.5fr]">
        <aside className="rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{l("Current city", "मौजूदा शहर")}</div>
              <div className="mt-1 text-xl font-semibold text-paper">{l("Kota", "कोटा")}</div>
            </div>
            <div className="rounded-full border border-brass/30 bg-brass/10 px-2 py-1 text-xs text-brass">{locationStatus ? locationLabels[locationStatus] : lookupLabels[lookup]}</div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-3">
            <div className="relative h-72 w-full overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_center,_rgba(245,158,11,0.2),_transparent_40%),linear-gradient(135deg,_rgba(15,23,42,1),_rgba(15,23,42,0.85))]">
              {activeSuppliers.map((supplier, index) => {
                const x = ((supplier.coordinates.lng - 75.8) * 1800) + 120;
                const y = ((25.2 - supplier.coordinates.lat) * 1800) + 80 + index * 8;

                return (
                  <div
                    key={supplier.id}
                    className="absolute flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-brass text-[8px] font-bold text-slate-950 shadow-lg"
                    style={{ left: `${Math.max(8, Math.min(92, x))}%`, top: `${Math.max(8, Math.min(92, y))}%` }}
                    title={supplier.name}
                  >
                    {index + 1}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            <div className="font-medium text-paper">{l("Nearby search context", "आस-पास की खोज")}</div>
            <div className="mt-2">{l("Radius: 15 km • Match score: strong for core materials • Live map fallback ready", "खोज का दायरा 15 किमी है। मुख्य निर्माण सामग्री के सप्लायर दिखाए गए हैं।")}</div>
          </div>
        </aside>

        <section className="space-y-4">
          {activeSuppliers.length > 0 ? (
            activeSuppliers.map((supplier) => (
              <article key={supplier.id} className="rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-soft">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-semibold text-paper">{supplier.name}</h2>
                      {supplier.verified && <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-emerald-300">{l("Verified", "सत्यापित")}</span>}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs uppercase tracking-[0.16em] text-slate-400">
                      <span>{locale === 'hi' ? hindiSupplierCategories[supplier.category] : supplier.category}</span>
                      <span>•</span>
                      <span>{supplier.distanceKm} {l("km away", "किमी दूर")}</span>
                      <span>•</span>
                      <span>{supplier.etaMinutes} {l("min", "मिनट")}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm text-slate-300">{l("Rating", "रेटिंग")}</div>
                    <div className="text-lg font-semibold text-brass">{supplier.rating.toFixed(1)} / 5</div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{l("Price band", "कीमत की सीमा")}</div>
                    <div className="mt-2 text-sm text-paper">{locale === 'hi' ? supplierPriceInHindi(supplier.priceBand) : supplier.priceBand}</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{l("Contact", "संपर्क")}</div>
                    <div className="mt-2 text-sm text-paper">{supplier.phone}</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{l("Address", "पता")}</div>
                    <div className="mt-2 text-sm text-paper">{supplier.address}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {supplier.serviceTags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">{locale === 'hi' ? supplierTagInHindi(tag) : tag}</span>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={`https://wa.me/${supplier.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-200"
                  >
                    {l("WhatsApp", "व्हाट्सऐप")}
                  </a>
                  <a
                    href={`tel:${supplier.phone.replace(/\s+/g, '')}`}
                    className="rounded-full border border-white/10 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100"
                  >
                    {l("Call supplier", "सप्लायर को कॉल करें")}
                  </a>
                  <button
                    type="button"
                    onClick={() => setSaved((current) => ({ ...current, [supplier.id]: !current[supplier.id] }))}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${
                      saved[supplier.id] ? 'bg-brass text-slate-950' : 'border border-white/10 bg-white/5 text-slate-200'
                    }`}
                  >
                    {saved[supplier.id] ? t('saved') : l("Save supplier", "सप्लायर सहेजें")}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-[28px] border border-dashed border-white/10 bg-white/5 p-10 text-center text-slate-300">
              {l("No nearby suppliers available for this filter. Try another category or pick the Kota fallback set.", "इस फ़िल्टर से आस-पास का कोई सप्लायर नहीं मिला। दूसरी श्रेणी या कोटा के उदाहरण देखें।")}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
