'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/language-provider';

type Summary = {
  id: string;
  name: string;
  inputs: { area?: number; builtUpAreaSqFt?: number } | null;
  total_cost: number | string | null;
  updated_at: string;
};

export function DashboardContent({ projects, name }: { projects: Summary[]; name?: string }) {
  const { l, t, locale } = useLanguage();
  const total = projects.reduce((sum, project) => sum + Number(project.total_cost ?? 0), 0);
  const date = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata' });
  const money = (value: number) => value ? l(`₹${(value / 100000).toFixed(1)}L`, `₹${(value / 100000).toFixed(1)} लाख`) : '—';

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-brass">{t('dashboard')}</div>
          <h1 className="mt-3 text-4xl font-semibold text-paper">{name ? l(`Welcome back, ${name}`, `स्वागत है, ${name}`) : t('login')}</h1>
        </div>
        <Link href="/projects/new" className="rounded-full bg-brass px-5 py-3 font-medium text-slate-950 transition hover:brightness-110">+ {t('newProject')}</Link>
      </div>
      <div className="mb-8 rounded-[28px] border border-brass/25 bg-brass/10 p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-brass">{l('Your workspace', 'आपका कार्यक्षेत्र')}</div>
            <div className="mt-2 text-3xl font-semibold text-paper">
              {l(`${projects.length} saved ${projects.length === 1 ? 'estimate' : 'estimates'}`, `${projects.length} सहेजे गए अनुमान`)}
            </div>
          </div>
          <Link href="/projects/new" className="rounded-full border border-brass/30 bg-slate-950/40 px-5 py-3 text-sm font-medium text-paper transition hover:border-brass/60">
            {l('Start a fresh estimate', 'नया लागत अनुमान शुरू करें')}
          </Link>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[[l('Saved projects', 'सहेजे गए प्रोजेक्ट'), String(projects.length)], [l('Projected total', 'अनुमानित कुल खर्च'), money(total)], [l('Supplier matches', 'मिलते-जुलते सप्लायर'), '—']].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-soft">
            <div className="text-sm text-slate-400">{label}</div>
            <div className="mt-3 text-3xl font-semibold text-paper">{value}</div>
          </div>
        ))}
      </div>
      <div className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <div className="text-lg font-medium text-paper">{l('Recent projects', 'हाल के प्रोजेक्ट')}</div>
          <Link href="/projects/new" className="text-sm text-brass">{t('newProject')}</Link>
        </div>
        {projects.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const area = project.inputs?.builtUpAreaSqFt ?? project.inputs?.area ?? 0;
              return (
                <div key={project.id} className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 shadow-soft transition hover:border-brass/30">
                  <div className="text-xl font-semibold text-paper" dir="auto">{project.name}</div>
                  <div className="mt-2 text-sm text-slate-400">{Number(area).toLocaleString('en-IN')} {l('sq ft', 'वर्ग फुट')}</div>
                  <div className="mt-5 text-3xl font-semibold text-brass">{money(Number(project.total_cost ?? 0))}</div>
                  <div className="mt-4 text-xs uppercase tracking-[0.18em] text-slate-400">
                    {l('Last edited', 'आखिरी बदलाव')} · {date.format(new Date(project.updated_at))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-slate-400">
            {l('No estimates yet. Create your first project to see it here.', 'अभी कोई अनुमान नहीं है। पहला प्रोजेक्ट बनाएँ, फिर उसका अनुमान यहाँ दिखेगा।')}
          </div>
        )}
      </div>
    </div>
  );
}
