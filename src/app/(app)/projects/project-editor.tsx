'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useStore } from 'zustand';
import { ArrowLeft, Download } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { estimateStageName, hindiBillUnits, hindiVolatility } from '@/lib/estimate-language';
import type { BillOfMaterials } from '@/engine';
import { defaultRates, defaultTargetRatePerSqFt } from '@/engine/rates';
import { projectPath } from '@/lib/project-path';
import { createProjectStore, useProjectStore } from '@/lib/project-store';
import type { SavedProject } from '@/lib/saved-project';
import { getAuthPageHref } from '@/lib/tool-return';
import { saveProjectEstimate } from './actions';
import { ProjectLineItems } from './project-line-items';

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

const materialDefaults = Object.fromEntries(defaultRates.map(({ materialKey, price }) => [materialKey, price]));

const materialOverrides = [
  { key: 'cement_opc', label: ['Cement OPC', 'ओपीसी सीमेंट'] },
  { key: 'steel_tmt', label: ['Steel TMT', 'टीएमटी स्टील'] },
  { key: 'sand_river', label: ['River sand', 'नदी की रेत'] },
  { key: 'aggregate_20mm', label: ['20 mm aggregate', '20 मिमी गिट्टी'] },
  { key: 'brick_red', label: ['Brick / block', 'ईंट / ब्लॉक'] },
  { key: 'tile_ceramic', label: ['Ceramic tile', 'सिरेमिक टाइल'] },
  { key: 'paint_interior', label: ['Interior paint', 'अंदर का पेंट'] },
] as const;

export function ProjectEditor({ saved }: { saved?: SavedProject }) {
  const { locale, l, t } = useLanguage();
  const router = useRouter();
  const [scopedStore] = useState(() => saved ? createProjectStore(saved.draft) : undefined);
  const { project, modifiers, overrides, estimate, setField, setModifier, setOverride, setDraft, resetDefault } = useStore(scopedStore ?? useProjectStore);
  const [snapshot, setSnapshot] = useState(saved);
  const projectId = useRef(saved?.id);
  const [saving, setSaving] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<'preparing' | 'failed'>();
  const [saveStatus, setSaveStatus] = useState<'invalid' | 'expired' | 'error' | 'conflict' | 'saved'>();
  const saveMessages = {
    invalid: l("Add a project name and built-up area greater than zero.", "प्रोजेक्ट का नाम और शून्य से बड़ा निर्मित क्षेत्रफल भरें।"),
    expired: l("Your session expired. Please sign in again.", "आपका सत्र समाप्त हो गया है। फिर से साइन इन करें।"),
    error: l("Could not save this estimate. Please try again.", "अनुमान सहेजा नहीं जा सका। फिर कोशिश करें।"),
    conflict: l("This project changed since you opened it. Open the latest saved version before making further edits.", "खोलने के बाद यह प्रोजेक्ट बदल गया है। आगे बदलाव करने से पहले इसका नया सहेजा हुआ संस्करण खोलें।"),
    saved: l("Changes saved to this project.", "बदलाव इसी प्रोजेक्ट में सहेज दिए गए हैं।"),
  };
  const lastSavedTotal = snapshot?.savedTotal;
  const costDrivers = [...estimate.stages].sort((a, b) => b.subtotal - a.subtotal).slice(0, 4);

  async function saveProject() {
    if (saving) return;
    const name = project.projectName.trim().slice(0, 120);
    if (!name || !Number.isFinite(project.builtUpAreaSqFt) || project.builtUpAreaSqFt <= 0) {
      setSaveStatus('invalid');
      return;
    }
    const id = projectId.current ??= crypto.randomUUID();
    const draft = { project: { ...project, projectName: name }, modifiers, overrides };
    setSaving(true);
    setSaveStatus(undefined);
    try {
      const result = await saveProjectEstimate({ id, expectedRevision: snapshot?.revision, draft });
      setSaveStatus(result.status);
      if (result.status === 'saved') {
        setDraft(result.draft);
        setSnapshot({ id: result.id, revision: result.revision, savedTotal: result.total, draft: result.draft });
        if (!saved) router.replace(projectPath(result.id));
      }
    } catch {
      setSaveStatus('error');
    } finally {
      setSaving(false);
    }
  }

  async function downloadPdf() {
    if (pdfStatus === 'preparing') return;
    setPdfStatus('preparing');
    try {
      const { downloadEstimatePdf } = await import('@/lib/estimate-pdf');
      await downloadEstimatePdf(project, estimate, locale);
      setPdfStatus(undefined);
    } catch {
      setPdfStatus('failed');
    }
  }

  function restoreInputs() {
    if (snapshot) setDraft(snapshot.draft);
    else resetDefault();
    setSaveStatus(undefined);
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      {saved && (
        <Link href="/dashboard#saved-projects" className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brass">
          <ArrowLeft size={16} aria-hidden="true" />{l('Back to saved projects', 'सहेजे गए प्रोजेक्ट पर लौटें')}
        </Link>
      )}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-[0.28em] text-brass">{saved ? l('Saved estimate', 'सहेजा गया अनुमान') : t('newProject')}</div>
          <h1 id="project-editor-heading" className="mt-3 break-words text-4xl font-semibold text-paper">{saved ? snapshot?.draft.project.projectName : l("Project wizard", "प्रोजेक्ट की जानकारी")}</h1>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <button type="button" onClick={saveProject} disabled={saving || saveStatus === 'conflict'} className="min-h-11 rounded-full bg-brass px-4 py-2 text-sm font-medium text-slate-950 disabled:opacity-60">{saving ? t('saving') : snapshot ? l('Save changes', 'बदलाव सहेजें') : l("Save estimate", "अनुमान सहेजें")}</button>
          {snapshot && (
            <button
              type="button"
              onClick={downloadPdf}
              disabled={saving || pdfStatus === 'preparing' || project.builtUpAreaSqFt <= 0 || !Number.isFinite(estimate.projectTotal)}
              aria-busy={pdfStatus === 'preparing'}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brass/50 bg-brass/10 px-4 py-2 text-sm font-medium text-paper transition hover:border-brass hover:bg-brass/20 disabled:opacity-60"
            >
              <Download size={16} aria-hidden="true" />
              {pdfStatus === 'preparing' ? l('Preparing PDF…', 'PDF बन रही है…') : l('Download PDF', 'PDF डाउनलोड करें')}
            </button>
          )}
          <button
          type="button"
          onClick={restoreInputs}
          disabled={saving || saveStatus === 'conflict'}
          className="min-h-11 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-brass/40 hover:text-paper disabled:opacity-60"
        >
          {snapshot ? l('Restore saved values', 'सहेजी गई जानकारी वापस लाएँ') : l("Reset to sample", "फिर से उदाहरण भरें")}
        </button>
        </div>
      </div>
      {saveStatus && (
        <div className="mb-5 max-w-2xl rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-paper" role={saveStatus === 'saved' ? 'status' : 'alert'}>
          {saveMessages[saveStatus]}
          {saveStatus === 'conflict' && projectId.current && (
            <a href={projectPath(projectId.current)} className="ml-2 inline-block font-semibold text-brass underline">{l('Open latest estimate', 'नया सहेजा अनुमान खोलें')}</a>
          )}
          {saveStatus === 'expired' && (
            <Link href={getAuthPageHref('/login', saved && projectPath(saved.id))} className="ml-2 inline-block font-semibold text-brass underline">{t('signIn')}</Link>
          )}
        </div>
      )}
      {pdfStatus === 'failed' && (
        <p className="mb-5 max-w-2xl rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-paper" role="alert">
          {l('The estimate PDF could not be downloaded. Try again.', 'अनुमान की PDF डाउनलोड नहीं हो सकी। फिर कोशिश करें।')}
        </p>
      )}

      <fieldset aria-labelledby="project-editor-heading" className="min-w-0" disabled={saving} onChangeCapture={() => { if (saveStatus === 'saved') setSaveStatus(undefined); }}>
        <div className="grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
          <div className="space-y-6 rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-soft">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block text-sm text-slate-200 md:col-span-2">
                {l("Project name", "प्रोजेक्ट का नाम")}
                <input
                  value={project.projectName}
                  maxLength={120}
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
                  {l(
                    `The default is ${formatCurrency(defaultTargetRatePerSqFt)} per sq ft, including allowances. Clear this field to calculate from item rates.`,
                    `डिफ़ॉल्ट दर ${formatCurrency(defaultTargetRatePerSqFt)} प्रति वर्ग फुट है, जिसमें अतिरिक्त खर्च शामिल हैं। मदवार दरों से गणना के लिए इसे खाली छोड़ें।`,
                  )}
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
            {lastSavedTotal != null && lastSavedTotal !== estimate.projectTotal && (
              <p className="mt-2 text-sm text-slate-300">{l(
                `Last saved total: ${formatCurrency(lastSavedTotal)}. The live estimate uses the inputs and rates shown here.`,
                `पिछली सहेजी गई लागत: ${formatCurrency(lastSavedTotal)}। नया अनुमान यहाँ की जानकारी और दरों से बनता है।`,
              )}</p>
            )}
            <div className="mt-2 text-sm text-slate-200">{l("Cost per sq ft", "प्रति वर्ग फुट लागत")}: {formatCurrency(estimate.perSqFt)}</div>
            <dl className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300">
              <div className="flex items-center justify-between gap-3">
                <dt>{l("Subtotal before allowances", "अतिरिक्त खर्चों से पहले की लागत")}</dt>
                <dd className="font-semibold">{formatCurrency(estimate.totalBeforeModifiers)}</dd>
              </div>
              <div className="flex justify-between gap-3"><dt>{l('GST', 'जीएसटी')}</dt><dd>{modifiers.gstPercent}%</dd></div>
              <div className="flex justify-between gap-3"><dt>{l('Contractor profit', 'ठेकेदार का मुनाफ़ा')}</dt><dd>{modifiers.contractorProfitPercent}%</dd></div>
              <div className="flex justify-between gap-3"><dt>{l('Contingency', 'आकस्मिक खर्च')}</dt><dd>{modifiers.contingencyPercent}%</dd></div>
            </dl>

            <div className="mt-6 space-y-4">
              <div className="text-sm uppercase tracking-[0.18em] text-slate-400">{l("Cost drivers", "खर्च के मुख्य हिस्से")}</div>
              {costDrivers.map((stage) => (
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
                  <ProjectLineItems items={stage.items} />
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
      </fieldset>
    </div>
  );
}
