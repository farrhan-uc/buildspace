'use client';

import { useState } from 'react';
import { useLanguage } from '@/components/language-provider';
import { estimateStageName, hindiBillUnits, hindiVolatility } from '@/lib/estimate-language';
import type { BillOfMaterials } from '@/engine';
import { useProjectStore } from '@/lib/project-store';
import { supabase } from '@/lib/supabase';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

const buildingTypeLabels = {
  residential_house: ['Residential house', 'आवासीय मकान'],
  duplex: ['Duplex', 'डुप्लेक्स'],
  villa: ['Villa', 'विला'],
  commercial_shop_cum_house: ['Commercial shop-cum-house', 'दुकान और मकान'],
} as const;

const structureTypeLabels = {
  rcc: ['RCC', 'आरसीसी'],
  load_bearing: ['Load bearing', 'भार उठाने वाली दीवारें'],
} as const;

const materialDefaults: Record<string, number> = {
  cement_opc: 460,
  steel_tmt: 92,
  sand_river: 82,
  aggregate_20mm: 62,
  brick_red: 10,
  tile_ceramic: 55,
  paint_interior: 210,
};

const materialOverrides = [
  { key: 'cement_opc', label: ['Cement OPC', 'ओपीसी सीमेंट'] },
  { key: 'steel_tmt', label: ['Steel TMT', 'टीएमटी स्टील'] },
  { key: 'sand_river', label: ['River sand', 'नदी की रेत'] },
  { key: 'aggregate_20mm', label: ['20 mm aggregate', '20 मिमी गिट्टी'] },
  { key: 'brick_red', label: ['Brick / block', 'ईंट / ब्लॉक'] },
  { key: 'tile_ceramic', label: ['Ceramic tile', 'सिरेमिक टाइल'] },
  { key: 'paint_interior', label: ['Interior paint', 'अंदर का पेंट'] },
] as const;

export default function NewProjectPage() {
  const { locale, l, t } = useLanguage();
  const { project, modifiers, overrides, estimate, setField, setModifier, setOverride, resetDefault } = useProjectStore();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'invalid' | 'expired' | 'error' | 'saved'>();
  const saveMessages = {
    invalid: l("Add a project name and built-up area greater than zero.", "प्रोजेक्ट का नाम और शून्य से बड़ा निर्मित क्षेत्रफल भरें।"),
    expired: l("Your session expired. Please sign in again.", "आपका सत्र समाप्त हो गया है। फिर से साइन इन करें।"),
    error: l("Could not save this estimate. Please try again.", "अनुमान सहेजा नहीं जा सका। फिर कोशिश करें।"),
    saved: l("Estimate saved to your workspace.", "अनुमान कार्यक्षेत्र में सहेज दिया गया है।"),
  };
  const saveProject = async () => {
    if (!project.projectName.trim() || project.builtUpAreaSqFt <= 0) { setSaveStatus('invalid'); return; }
    setSaving(true); setSaveStatus(undefined);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaveStatus('expired'); setSaving(false); return; }
    const { error } = await supabase.from('projects').upsert({ user_id: user.id, name: project.projectName.trim().slice(0, 120), inputs: project, modifiers: modifiers, total_cost: estimate.projectTotal, updated_at: new Date().toISOString() }, { onConflict: 'id' });
    setSaving(false); setSaveStatus(error ? 'error' : 'saved');
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.28em] text-brass">{t('newProject')}</div>
          <h1 className="mt-3 text-4xl font-semibold text-paper">{l("Project wizard", "प्रोजेक्ट की जानकारी")}</h1>
        </div>
        <div className="flex items-center gap-3">
          {saveStatus && <span role="status" className="text-sm text-slate-300">{saveMessages[saveStatus]}</span>}
          <button type="button" onClick={saveProject} disabled={saving} className="rounded-full bg-brass px-4 py-2 text-sm font-medium text-slate-950 disabled:opacity-60">{saving ? t('saving') : l("Save estimate", "अनुमान सहेजें")}</button>
          <button
          type="button"
          onClick={resetDefault}
          className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-brass/40 hover:text-paper"
        >
          {l("Reset to sample", "फिर से उदाहरण भरें")}
        </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
        <div className="space-y-6 rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-soft">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="block text-sm text-slate-200 md:col-span-2">
              {l("Project name", "प्रोजेक्ट का नाम")}
              <input
                value={project.projectName}
                onChange={(event) => setField('projectName', event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("City", "शहर")}
              <input
                value={project.city}
                onChange={(event) => setField('city', event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Region", "क्षेत्र")}
              <input
                value={project.region ?? 'Kota'}
                onChange={(event) => setField('region', event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Building type", "भवन का प्रकार")}
              <select
                value={project.buildingType}
                onChange={(event) => setField('buildingType', event.target.value as typeof project.buildingType)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              >
                {Object.entries(buildingTypeLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {l(label[0], label[1])}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm text-slate-200">
              {l("Structure type", "ढाँचे का प्रकार")}
              <select
                value={project.structureType}
                onChange={(event) => setField('structureType', event.target.value as typeof project.structureType)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              >
                {Object.entries(structureTypeLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {l(label[0], label[1])}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm text-slate-200">
              {l("Plot area (sq ft)", "प्लॉट का क्षेत्रफल (वर्ग फुट)")}
              <input
                type="number"
                min={0}
                value={project.plotAreaSqFt}
                onChange={(event) => setField('plotAreaSqFt', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Built-up area (sq ft)", "निर्मित क्षेत्रफल (वर्ग फुट)")}
              <input
                type="number"
                min={0}
                value={project.builtUpAreaSqFt}
                onChange={(event) => setField('builtUpAreaSqFt', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Target cost per sq ft (₹, optional)", "प्रति वर्ग फुट लक्ष्य दर (₹, वैकल्पिक)")}
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={project.targetRatePerSqFt ?? ''}
                onChange={(event) => {
                  const rate = event.currentTarget.valueAsNumber;
                  setField('targetRatePerSqFt', Number.isFinite(rate) && rate > 0 ? rate : undefined);
                }}
                aria-describedby="target-rate-help"
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
              <span id="target-rate-help" className="mt-1 block text-sm text-muted">
                {l("Includes taxes and other modifiers. Scales all stages for this estimate. Clear to use calculated costs.", "इस दर में कर और दूसरे अतिरिक्त खर्च शामिल हैं। इससे सभी चरणों का अनुमान बदलता है। गणना से निकली लागत देखने के लिए इसे खाली छोड़ें।")}
              </span>
            </label>

            <label className="block text-sm text-slate-200">
              {l("Floors", "मंज़िलें")}
              <input
                type="number"
                min={1}
                value={project.floors}
                onChange={(event) => setField('floors', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Floor height (ft)", "मंज़िल की ऊँचाई (फुट)")}
              <input
                type="number"
                min={0}
                value={project.floorHeight}
                onChange={(event) => setField('floorHeight', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Bedrooms", "बेडरूम")}
              <input
                type="number"
                min={0}
                value={project.bedroomCount}
                onChange={(event) => setField('bedroomCount', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Bathrooms", "बाथरूम")}
              <input
                type="number"
                min={0}
                value={project.bathroomCount}
                onChange={(event) => setField('bathroomCount', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Kitchen count", "रसोई की संख्या")}
              <input
                type="number"
                min={0}
                value={project.kitchenCount}
                onChange={(event) => setField('kitchenCount', Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              />
            </label>

            <label className="block text-sm text-slate-200">
              {l("Quality tier", "फिनिशिंग का स्तर")}
              <select
                value={project.qualityTier}
                onChange={(event) => setField('qualityTier', event.target.value as typeof project.qualityTier)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              >
                <option value="Economy">{l("Economy", "किफ़ायती")}</option>
                <option value="Standard">{l("Standard", "मानक")}</option>
                <option value="Premium">{l("Premium", "प्रीमियम")}</option>
                <option value="Luxury">{l("Luxury", "लक्ज़री")}</option>
              </select>
            </label>

            <label className="block text-sm text-slate-200 md:col-span-2">
              {l("Labour model", "काम का तरीका")}
              <select
                value={project.labourModel}
                onChange={(event) => setField('labourModel', event.target.value as typeof project.labourModel)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
              >
                <option value="labour_only">{l("Labour only", "सिर्फ़ मज़दूरी")}</option>
                <option value="material_labour">{l("Material + labour", "सामग्री और मज़दूरी")}</option>
                <option value="owner_material">{l("Owner supplied materials", "मालिक सामग्री देगा")}</option>
              </select>
            </label>
          </div>
        </div>

        <aside className="rounded-[28px] border border-brass/20 bg-brass/10 p-6 shadow-soft">
          <div className="text-xs uppercase tracking-[0.24em] text-brass">{l("Live estimate", "तुरंत लागत अनुमान")}</div>
          <div className="mt-4 text-4xl font-semibold text-paper">{formatCurrency(estimate.projectTotal)}</div>
          <div className="mt-2 text-sm text-slate-200">{l("Cost per sq ft", "प्रति वर्ग फुट लागत")}: {formatCurrency(estimate.perSqFt)}</div>
          <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
            <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
              <span>{l("Project range", "प्रोजेक्ट की लागत सीमा")}</span>
              <span>{formatCurrency(estimate.totalBeforeModifiers)}</span>
            </div>
            <div className="mt-4 h-2.5 rounded-full bg-slate-900/80">
              <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-brass to-amber-300" />
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="text-sm uppercase tracking-[0.18em] text-slate-400">{l("Cost drivers", "खर्च के मुख्य हिस्से")}</div>
            {estimate.stages.slice(0, 4).map((stage) => (
              <div key={stage.stageKey} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/40 px-3 py-2">
                <span className="text-sm text-slate-200">{estimateStageName(stage, locale)}</span>
                <span className="text-sm font-medium text-brass">{formatCurrency(stage.subtotal)}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
        <section className="rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-paper">{l("Stage estimate", "चरणवार अनुमान")}</h2>
            <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{estimate.stages.length} {l("stages", "चरण")}</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {estimate.stages.map((stage) => (
              <div key={stage.stageKey} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-paper">{estimateStageName(stage, locale)}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">{stage.percentOfProject}%</div>
                  </div>
                  <div className="text-right text-base font-semibold text-brass">{formatCurrency(stage.subtotal)}</div>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-brass to-amber-300" style={{ width: `${Math.min(stage.percentOfProject, 100)}%` }} />
                </div>
                <div className="mt-3 text-xs text-slate-400">{l("Range", "लागत सीमा")}: {formatCurrency(stage.range.min)} – {formatCurrency(stage.range.max)}</div>
              </div>
            ))}
          </div>
        </section>

        <aside className="rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
          <h2 className="text-xl font-semibold text-paper">{l("BOM snapshot", "निर्माण सामग्री की मात्रा")}</h2>
          <div className="mt-5 grid gap-3">
            {Object.entries(estimate.bom).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="text-sm text-slate-300">
                  {locale === 'hi' ? hindiBillUnits[key as keyof BillOfMaterials] : key
                    .replace(/([A-Z])/g, ' $1')
                    .replace(/^./, (letter) => letter.toUpperCase())}
                </span>
                <span className="font-medium text-paper">{value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <div id="estimate-rates" className="mt-8 scroll-mt-24 rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-paper">{l("Editable rate overrides", "सामग्री की दरें बदलें")}</h2>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{locale === 'hi' ? hindiVolatility[modifiers.rateVolatility] : modifiers.rateVolatility}</div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {materialOverrides.map(({ key, label }) => (
            <label key={key} className="block rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
              {l(label[0], label[1])}
              <input
                type="number"
                min={0}
                value={overrides[key] ?? materialDefaults[key] ?? 0}
                onChange={(event) => setOverride(key, Number(event.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-paper outline-none transition focus:border-brass/60"
              />
            </label>
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <label className="block text-sm text-slate-200">
            {l("GST %", "जीएसटी %")}
            <input
              type="number"
              value={modifiers.gstPercent}
              onChange={(event) => setModifier('gstPercent', Number(event.target.value))}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
            />
          </label>
          <label className="block text-sm text-slate-200">
            {l("Contractor profit %", "ठेकेदार का मुनाफ़ा %")}
            <input
              type="number"
              value={modifiers.contractorProfitPercent}
              onChange={(event) => setModifier('contractorProfitPercent', Number(event.target.value))}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
            />
          </label>
          <label className="block text-sm text-slate-200">
            {l("Contingency %", "आकस्मिक खर्च %")}
            <input
              type="number"
              value={modifiers.contingencyPercent}
              onChange={(event) => setModifier('contingencyPercent', Number(event.target.value))}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
