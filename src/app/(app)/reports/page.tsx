'use client';

import { useMemo } from 'react';
import { useLanguage } from '@/components/language-provider';
import { useProjectStore } from '@/lib/project-store';
import { estimateStageName, hindiModifiers, hindiVolatility } from '@/lib/estimate-language';
import type { ProjectSettings } from '@/engine';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

const downloadCsv = (filename: string, rows: Record<string, string | number>[], unicode: boolean) => {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((key) => `"${String(row[key]).replace(/\"/g, '""')}"`)
        .join(','),
    ),
  ].join('\n');
  const blob = new Blob(unicode ? ['\uFEFF', csv] : [csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function ReportsPage() {
  const { l, t, locale } = useLanguage();
  const { estimate, project } = useProjectStore();

  const topStages = useMemo(
    () => [...estimate.stages].sort((a, b) => b.subtotal - a.subtotal).slice(0, 5),
    [estimate.stages],
  );

  const exportRows = useMemo(
    () =>
      estimate.stages.map((stage) => ({
        [l("stage", "चरण")]: estimateStageName(stage, locale),
        [l("subtotal", "उप-योग")]: Math.round(stage.subtotal),
        [l("percent", "प्रतिशत")]: stage.percentOfProject,
        [l("range_min", "न्यूनतम")]: Math.round(stage.range.min),
        [l("range_expected", "अपेक्षित")]: Math.round(stage.range.expected),
        [l("range_max", "अधिकतम")]: Math.round(stage.range.max),
      })),
    [estimate.stages, locale, l],
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-brass">{t('reports')}</div>
          <h1 className="mt-3 text-4xl font-semibold text-paper">{l("Estimate summary and exports", "लागत अनुमान का सार और डाउनलोड")}</h1>
        </div>

        <button
          type="button"
          onClick={() => downloadCsv('buildspace-estimate.csv', exportRows, locale === 'hi')}
          className="rounded-full bg-brass px-5 py-3 font-medium text-slate-950"
        >
          {l("Export CSV", "CSV डाउनलोड करें")}
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-6">
          <div className="rounded-[28px] border border-white/10 bg-white/5 p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{l("Project", "प्रोजेक्ट")}</div>
                <div className="mt-2 text-3xl font-semibold text-paper">{project.projectName}</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-slate-400">{l("Total", "कुल खर्च")}</div>
                <div className="text-3xl font-semibold text-brass">{formatCurrency(estimate.projectTotal)}</div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {[
                [l("Built-up area", "निर्मित क्षेत्रफल"), `${project.builtUpAreaSqFt.toLocaleString('en-IN')} ${l("sq ft", "वर्ग फुट")}`],
                [project.targetRatePerSqFt ? l("Target per sq ft", "प्रति वर्ग फुट लक्ष्य") : l("Per sq ft", "प्रति वर्ग फुट"), formatCurrency(estimate.perSqFt)],
                [l("Projection", "स्थान"), `${project.region ?? project.city} / ${project.city}`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</div>
                  <div className="mt-2 text-lg font-medium text-paper">{value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
            <div className="mb-5 text-xl font-semibold text-paper">{l("Cost drivers", "खर्च के मुख्य हिस्से")}</div>
            <div className="space-y-4">
              {topStages.map((stage) => (
                <div key={stage.stageKey} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-base font-medium text-paper">{estimateStageName(stage, locale)}</div>
                    <div className="text-base font-semibold text-brass">{formatCurrency(stage.subtotal)}</div>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brass to-amber-300"
                      style={{ width: `${Math.min(stage.percentOfProject, 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 text-xs text-slate-400">{l("Range", "लागत सीमा")}: {formatCurrency(stage.range.min)} – {formatCurrency(stage.range.max)}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{l("Modifiers", "अतिरिक्त दरें")}</div>
            <div className="mt-5 space-y-3">
              {Object.entries(estimate.modifiers).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                  <span className="capitalize text-slate-300">{locale === 'hi' ? hindiModifiers[key as keyof ProjectSettings] : key.replace(/([A-Z])/g, ' $1').trim()}</span>
                  <span className="font-medium text-paper">{typeof value === 'string' ? (locale === 'hi' ? hindiVolatility[value] : value) : `${value}%`}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-white/5 p-6">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{l("Export package", "डाउनलोड की जानकारी")}</div>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="font-medium text-paper">{l("CSV summary", "CSV सारांश")}</div>
                <div className="mt-1">{l("Stage totals, ranges, and cost contribution.", "हर चरण का खर्च, उसकी लागत सीमा और कुल खर्च में हिस्सा।")}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="font-medium text-paper">{l("PDF-ready report", "PDF के लिए तैयार रिपोर्ट")}</div>
                <div className="mt-1">{l("Prepared for a contractor or owner handoff view.", "ठेकेदार या मकान मालिक के साथ साझा करने के लिए सारांश।")}</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
