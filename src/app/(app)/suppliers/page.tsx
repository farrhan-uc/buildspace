'use client';

import { useEffect, useState } from 'react';
import { supplierCategories, type Supplier } from '@/lib/suppliers';

export default function SupplierPage() {
  const [category, setCategory] = useState('all');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [latency, setLatency] = useState('Loading sample listings…');
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    const fetchSuppliers = async () => {
      try {
        const response = await fetch(`/api/suppliers?category=${category}`);
        if (!response.ok) throw new Error('Request failed');
        const payload = await response.json();
        if (!active) return;
        setSuppliers(payload.suppliers ?? []);
        setLatency('Sample listings for Kota');
      } catch {
        if (!active) return;
        setSuppliers([]);
        setLatency('Sample listings could not be loaded');
      }
    };

    void fetchSuppliers();
    return () => { active = false; };
  }, [category]);

  const activeSuppliers = suppliers;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-brass">Supplier discovery</div>
          <h1 className="mt-3 text-4xl font-semibold text-paper">Sample Kota suppliers</h1>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        {supplierCategories.map(({ key, label }) => (
          <button
            key={key}
            aria-pressed={category === key}
            type="button"
            onClick={() => setCategory(key)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              category === key ? 'bg-brass text-slate-950' : 'border border-white/10 bg-white/5 text-slate-200 hover:border-brass/40'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_1.5fr]">
        <aside className="rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Sample city</div>
              <div className="mt-1 text-xl font-semibold text-paper">Kota</div>
            </div>
            <div className="rounded-full border border-brass/30 bg-brass/10 px-2 py-1 text-xs text-brass">{latency}</div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-3">
            <div className="relative h-72 w-full overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_center,_rgba(245,158,11,0.2),_transparent_40%),linear-gradient(135deg,_rgba(15,23,42,1),_rgba(15,23,42,0.85))]">
              {activeSuppliers.map((supplier, index) => {
                const x = 8 + ((supplier.coordinates.lng - 75.80) / 0.12) * 84;
                const y = 8 + ((25.21 - supplier.coordinates.lat) / 0.06) * 84;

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
            <div className="font-medium text-paper">About these listings</div>
            <div className="mt-2">Distances, prices and ratings are sample values for Kota. Confirm current details with a supplier before ordering.</div>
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
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs uppercase tracking-[0.16em] text-slate-400">
                      <span>{supplier.category}</span>
                      <span>•</span>
                      <span>{supplier.distanceKm} km away</span>
                      <span>•</span>
                      <span>{supplier.etaMinutes} min</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm text-slate-300">Rating</div>
                    <div className="text-lg font-semibold text-brass">{supplier.rating.toFixed(1)} / 5</div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Price band</div>
                    <div className="mt-2 text-sm text-paper">{supplier.priceBand}</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Contact</div>
                    <div className="mt-2 text-sm text-paper">Sample listing only</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Address</div>
                    <div className="mt-2 text-sm text-paper">{supplier.address}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {supplier.serviceTags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">{tag}</span>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSaved((current) => ({ ...current, [supplier.id]: !current[supplier.id] }))}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${
                      saved[supplier.id] ? 'bg-brass text-slate-950' : 'border border-white/10 bg-white/5 text-slate-200'
                    }`}
                  >
                    {saved[supplier.id] ? 'Saved' : 'Save for this visit'}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-[28px] border border-dashed border-white/10 bg-white/5 p-10 text-center text-slate-300">
              No nearby suppliers available for this filter. Try another category.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
