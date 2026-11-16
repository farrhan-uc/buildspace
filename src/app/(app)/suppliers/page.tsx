'use client';

import { FormEvent, useEffect, useState } from 'react';
import { supplierCategories, supplierPageSize, type Supplier, type SupplierSort } from '@/lib/suppliers';
import { supabase } from '@/lib/supabase';

const fieldClass = 'mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none focus:border-brass';

type Submission = {
  name: string;
  category: string;
  address: string;
  city: string;
  district: string;
  postalCode: string;
  phone: string;
  whatsapp: string;
  website: string;
  description: string;
  lat: string;
  lng: string;
};

const emptySubmission: Submission = {
  name: '',
  category: 'cement',
  address: '',
  city: '',
  district: '',
  postalCode: '',
  phone: '',
  whatsapp: '',
  website: '',
  description: '',
  lat: '',
  lng: '',
};

function getSafeWebsiteUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function SupplierPage() {
  const [category, setCategory] = useState('all');
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(25);
  const [sort, setSort] = useState<SupplierSort>('distance');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [submission, setSubmission] = useState<Submission>(emptySubmission);
  const [submitting, setSubmitting] = useState(false);
  const [ratingDraft, setRatingDraft] = useState<Record<string, number>>({});
  const [ratingBusy, setRatingBusy] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const loadSuppliers = async () => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({
        category,
        query,
        radius: String(radius),
        sort,
        page: String(page),
        verifiedOnly: String(verifiedOnly),
      });
      if (location) {
        params.set('lat', String(location.lat));
        params.set('lng', String(location.lng));
      }

      try {
        const response = await fetch(`/api/suppliers?${params.toString()}`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Supplier search is unavailable.');
        if (active) {
          setSuppliers(result.suppliers ?? []);
          setTotal(result.total ?? 0);
        }
      } catch (requestError) {
        if (!active || (requestError instanceof Error && requestError.name === 'AbortError')) return;
        setSuppliers([]);
        setTotal(0);
        setError(requestError instanceof Error ? requestError.message : 'Supplier search is unavailable.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSuppliers();
    return () => {
      active = false;
      controller.abort();
    };
  }, [category, query, location, radius, sort, verifiedOnly, page]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) return;
      const { data, error: savedError } = await supabase
        .from('saved_suppliers')
        .select('supplier_id')
        .eq('user_id', user.id);
      if (savedError || !active) return;
      setSaved(Object.fromEntries(data.map((row: { supplier_id: string }) => [row.supplier_id, true])));
    })();
    return () => { active = false; };
  }, []);

  const requestLocation = () => {
    setLocationMessage('');
    if (!navigator.geolocation) {
      setLocationMessage('Location is not available in this browser. Search by city, area, district or PIN code instead.');
      return;
    }

    setLocationBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ lat: coords.latitude, lng: coords.longitude });
        setPage(1);
        setLocationMessage('Nearby distances use your current GPS position. Your location is not saved.');
        setLocationBusy(false);
      },
      (geolocationError) => {
        const message = geolocationError.code === geolocationError.PERMISSION_DENIED
          ? 'Location permission was denied. Search by city, area, district or PIN code instead.'
          : geolocationError.code === geolocationError.TIMEOUT
            ? 'Could not get your location in time. Try again or search by city, area, district or PIN code.'
            : 'Could not get your location. Search by city, area, district or PIN code instead.';
        setLocationMessage(message);
        setLocationBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(queryInput.trim());
    setPage(1);
  };

  const toggleSaved = async (supplier: Supplier) => {
    setError('');
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setError('Sign in to save suppliers.');
      return;
    }

    const isSaved = Boolean(saved[supplier.id]);
    const result = isSaved
      ? await supabase.from('saved_suppliers').delete().eq('user_id', user.id).eq('supplier_id', supplier.id)
      : await supabase.from('saved_suppliers').upsert({ user_id: user.id, supplier_id: supplier.id }, { onConflict: 'user_id,supplier_id' });
    if (result.error) {
      setError('Could not update your saved suppliers. Please try again.');
      return;
    }
    setSaved((current) => ({ ...current, [supplier.id]: !isSaved }));
  };

  const submitSupplier = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    const payload = {
      ...submission,
      lat: submission.lat ? Number(submission.lat) : undefined,
      lng: submission.lng ? Number(submission.lng) : undefined,
    };

    try {
      const response = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Supplier submission failed.');
      setSubmission(emptySubmission);
      setSubmissionOpen(false);
      setNotice('Supplier submitted for admin review. It will appear in search after approval.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Supplier submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const submitRating = async (event: FormEvent<HTMLFormElement>, supplierId: string) => {
    event.preventDefault();
    setRatingBusy(supplierId);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/suppliers/${supplierId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: ratingDraft[supplierId] ?? 5 }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Your rating could not be saved.');
      setNotice('Your rating was saved.');
      const params = new URLSearchParams({
        category,
        query,
        radius: String(radius),
        sort,
        page: String(page),
        verifiedOnly: String(verifiedOnly),
      });
      if (location) {
        params.set('lat', String(location.lat));
        params.set('lng', String(location.lng));
      }
      const refresh = await fetch(`/api/suppliers?${params.toString()}`);
      const refreshed = await refresh.json();
      if (refresh.ok) {
        setSuppliers(refreshed.suppliers ?? []);
        setTotal(refreshed.total ?? 0);
      }
    } catch (ratingError) {
      setError(ratingError instanceof Error ? ratingError.message : 'Your rating could not be saved.');
    } finally {
      setRatingBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-brass">Supplier discovery</div>
          <h1 className="mt-3 text-4xl font-semibold text-paper">Find material suppliers</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">Search approved supplier listings. GPS is used only when you choose to share it.</p>
        </div>
        <button
          type="button"
          onClick={requestLocation}
          disabled={locationBusy}
          className="rounded-full bg-brass px-5 py-3 font-medium text-slate-950 disabled:opacity-60"
        >
          {locationBusy ? 'Finding location…' : location ? 'Refresh my location' : 'Use my location'}
        </button>
      </div>

      {locationMessage ? <p role="status" className="mb-4 text-sm text-slate-300">{locationMessage}</p> : null}
      {error ? <div role="alert" className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div> : null}
      {notice ? <div role="status" className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{notice}</div> : null}

      <form onSubmit={submitSearch} className="mb-5 grid gap-3 rounded-[28px] border border-white/10 bg-white/5 p-5 md:grid-cols-[minmax(0,1fr)_auto]">
        <label className="text-sm text-slate-200">
          Search city, area, district or PIN code
          <input
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            maxLength={120}
            className={fieldClass}
            placeholder="For example: Kota, Talwandi or 324005"
          />
        </label>
        <button type="submit" className="self-end rounded-xl border border-white/15 bg-slate-900 px-5 py-3 text-sm font-medium text-paper hover:border-brass/50">Search</button>
      </form>

      <div className="mb-6 grid gap-4 rounded-[28px] border border-white/10 bg-slate-950/70 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm text-slate-200">
          Material category
          <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className={fieldClass}>
            {supplierCategories.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-200">
          Sort by
          <select value={sort} onChange={(event) => { setSort(event.target.value as SupplierSort); setPage(1); }} className={fieldClass}>
            <option value="distance">Nearest (GPS only)</option>
            <option value="verified">Verified first</option>
            <option value="rating">Highest user rating</option>
          </select>
        </label>
        <label className="text-sm text-slate-200">
          GPS search radius
          <select value={radius} disabled={!location} onChange={(event) => { setRadius(Number(event.target.value)); setPage(1); }} className={`${fieldClass} disabled:opacity-50`}>
            {[5, 10, 15, 25, 50, 100, 250].map((distance) => <option key={distance} value={distance}>{distance} km</option>)}
          </select>
          {!location ? <span className="mt-1 block text-xs text-slate-400">Choose “Use my location” to enable distance filtering.</span> : null}
        </label>
        <label className="flex items-center gap-3 self-center rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
          <input type="checkbox" checked={verifiedOnly} onChange={(event) => { setVerifiedOnly(event.target.checked); setPage(1); }} className="h-4 w-4 accent-amber-400" />
          Verified suppliers only
        </label>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
        <span>{loading ? 'Searching suppliers…' : `${total} ${total === 1 ? 'supplier' : 'suppliers'} found`}</span>
        <button type="button" onClick={() => { setSubmissionOpen((open) => !open); setError(''); }} className="rounded-full border border-brass/40 px-4 py-2 text-brass hover:bg-brass/10">
          {submissionOpen ? 'Close supplier form' : 'Add a supplier'}
        </button>
      </div>

      {submissionOpen ? (
        <form onSubmit={submitSupplier} className="mb-6 rounded-[28px] border border-brass/25 bg-slate-950/70 p-6">
          <h2 className="text-xl font-semibold text-paper">Submit a supplier for review</h2>
          <p className="mt-2 text-sm text-slate-300">Listings stay private until an admin approves them. Only provide public business contact details.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-200">Business name<input required minLength={2} maxLength={120} value={submission.name} onChange={(event) => setSubmission((item) => ({ ...item, name: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">Material category<select value={submission.category} onChange={(event) => setSubmission((item) => ({ ...item, category: event.target.value }))} className={fieldClass}>{supplierCategories.filter(({ key }) => key !== 'all').map(({ key, label }) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label className="text-sm text-slate-200 sm:col-span-2">Street address<input required maxLength={240} value={submission.address} onChange={(event) => setSubmission((item) => ({ ...item, address: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">City<input required maxLength={100} value={submission.city} onChange={(event) => setSubmission((item) => ({ ...item, city: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">District<input maxLength={100} value={submission.district} onChange={(event) => setSubmission((item) => ({ ...item, district: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">PIN code<input maxLength={16} value={submission.postalCode} onChange={(event) => setSubmission((item) => ({ ...item, postalCode: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">Business phone<input type="tel" maxLength={32} value={submission.phone} onChange={(event) => setSubmission((item) => ({ ...item, phone: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">WhatsApp number (if available)<input type="tel" maxLength={32} value={submission.whatsapp} onChange={(event) => setSubmission((item) => ({ ...item, whatsapp: event.target.value }))} className={fieldClass} placeholder="Include country code, e.g. +91…" /></label>
            <label className="text-sm text-slate-200">Business website<input type="url" maxLength={2048} value={submission.website} onChange={(event) => setSubmission((item) => ({ ...item, website: event.target.value }))} className={fieldClass} placeholder="https://example.com" /></label>
            <label className="text-sm text-slate-200">Latitude (optional, exact shop location)<input type="number" step="any" min="-90" max="90" value={submission.lat} onChange={(event) => setSubmission((item) => ({ ...item, lat: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200">Longitude (optional, exact shop location)<input type="number" step="any" min="-180" max="180" value={submission.lng} onChange={(event) => setSubmission((item) => ({ ...item, lng: event.target.value }))} className={fieldClass} /></label>
            <label className="text-sm text-slate-200 sm:col-span-2">Business details (optional)<textarea maxLength={500} value={submission.description} onChange={(event) => setSubmission((item) => ({ ...item, description: event.target.value }))} className={fieldClass} rows={3} /></label>
          </div>
          <button type="submit" disabled={submitting} className="mt-5 rounded-full bg-brass px-5 py-3 font-medium text-slate-950 disabled:opacity-60">{submitting ? 'Submitting…' : 'Submit for admin review'}</button>
        </form>
      ) : null}

      <section aria-label="Supplier results" className="space-y-4">
        {loading ? <div role="status" className="rounded-[28px] border border-white/10 bg-white/5 p-8 text-slate-300">Loading approved suppliers…</div> : null}
        {!loading && !error && suppliers.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/10 bg-white/5 p-10 text-center text-slate-300">
            <h2 className="text-lg font-medium text-paper">No suppliers match this search</h2>
            <p className="mt-2 text-sm">Try a wider GPS radius, another material or location, or submit a supplier for review.</p>
          </div>
        ) : null}
        {!loading ? suppliers.map((supplier) => {
          const mapSearch = supplier.coordinates
            ? `${supplier.coordinates.lat},${supplier.coordinates.lng}`
            : [supplier.address, supplier.city, supplier.district, supplier.postalCode].filter(Boolean).join(', ');
          const mapUrl = mapSearch ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearch)}` : null;
          const categoryLabels = supplier.category.map((key) => supplierCategories.find((item) => item.key === key)?.label ?? key);
          const phoneDigits = supplier.phone?.replace(/\D/g, '') ?? '';
          const whatsappDigits = supplier.whatsapp?.replace(/\D/g, '') ?? '';
          const canCall = phoneDigits.length >= 7 && phoneDigits.length <= 15;
          const canWhatsApp = whatsappDigits.length >= 7 && whatsappDigits.length <= 15;
          const websiteUrl = getSafeWebsiteUrl(supplier.website);

          return (
            <article key={supplier.id} className="rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-soft">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold text-paper">{supplier.name}</h2>
                    {supplier.verified ? <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-emerald-300">Verified</span> : null}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs uppercase tracking-[0.12em] text-slate-400">
                    {categoryLabels.map((label) => <span key={label}>{label}</span>)}
                    {supplier.distanceKm !== null ? <span>• {supplier.distanceKm.toFixed(1)} km away</span> : null}
                  </div>
                </div>
                <div className="md:text-right">
                  {supplier.rating !== null ? (
                    <>
                      <div className="text-lg font-semibold text-brass">{supplier.rating.toFixed(1)} / 5</div>
                      <div className="text-xs text-slate-400">{supplier.ratingCount} user {supplier.ratingCount === 1 ? 'rating' : 'ratings'}</div>
                    </>
                  ) : <div className="text-sm text-slate-400">No ratings yet</div>}
                </div>
              </div>

              {supplier.description ? <p className="mt-4 text-sm text-slate-300">{supplier.description}</p> : null}
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {supplier.address || supplier.city || supplier.district || supplier.postalCode ? (
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Address</div>
                    <div className="mt-2 text-sm text-paper">{[supplier.address, supplier.city, supplier.district, supplier.postalCode].filter(Boolean).join(', ')}</div>
                  </div>
                ) : null}
                {supplier.phone ? (
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Business phone</div>
                    {canCall ? <a href={`tel:${phoneDigits}`} className="mt-2 inline-block text-sm text-paper hover:text-brass">{supplier.phone}</a> : <div className="mt-2 text-sm text-paper">{supplier.phone}</div>}
                  </div>
                ) : null}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {canCall ? <a href={`tel:${phoneDigits}`} className="rounded-full border border-white/10 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100">Call supplier</a> : null}
                {canWhatsApp ? <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer" className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-200">WhatsApp</a> : null}
                {mapUrl ? <a href={mapUrl} target="_blank" rel="noreferrer" className="rounded-full border border-white/10 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100">Open in Maps</a> : null}
                {websiteUrl ? <a href={websiteUrl} target="_blank" rel="noreferrer" className="rounded-full border border-white/10 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100">Website</a> : null}
                <button type="button" onClick={() => void toggleSaved(supplier)} className={`rounded-full px-4 py-2 text-sm font-medium ${saved[supplier.id] ? 'bg-brass text-slate-950' : 'border border-white/10 bg-white/5 text-slate-200'}`}>
                  {saved[supplier.id] ? 'Saved' : 'Save supplier'}
                </button>
                <details className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200">
                  <summary className="cursor-pointer">Rate supplier</summary>
                  <form onSubmit={(event) => void submitRating(event, supplier.id)} className="mt-3 flex items-center gap-2">
                    <select aria-label={`Your rating for ${supplier.name}`} value={ratingDraft[supplier.id] ?? 5} onChange={(event) => setRatingDraft((current) => ({ ...current, [supplier.id]: Number(event.target.value) }))} className="rounded-lg border border-white/10 bg-slate-950 px-2 py-2 text-paper">
                      {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
                    </select>
                    <button type="submit" disabled={ratingBusy === supplier.id} className="rounded-lg bg-brass px-3 py-2 text-slate-950 disabled:opacity-60">{ratingBusy === supplier.id ? 'Saving…' : 'Save rating'}</button>
                  </form>
                  <p className="mt-2 text-xs text-slate-400">One rating per signed-in account; you can update your rating.</p>
                </details>
              </div>
            </article>
          );
        }) : null}
      </section>

      {!loading && total > supplierPageSize ? (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 disabled:opacity-40">Previous</button>
          <span className="text-sm text-slate-400">Page {page} of {Math.ceil(total / supplierPageSize)}</span>
          <button type="button" disabled={page >= Math.ceil(total / supplierPageSize)} onClick={() => setPage((current) => current + 1)} className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 disabled:opacity-40">Next</button>
        </div>
      ) : null}

      <p className="mt-8 text-xs leading-relaxed text-slate-400">
        Manual location search matches supplier addresses; it does not guess your coordinates. Distances are shown only when you choose GPS and a supplier has verified coordinates. There is no map service configured for an embedded map.
      </p>
    </div>
  );
}
