'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useStore } from 'zustand';
import { shallow } from 'zustand/shallow';
import { ArrowLeft, Building2, Calculator, CalendarDays, ChevronDown, CircleDollarSign, ClipboardList, Download, Layers3, MapPin, Package, Pencil, RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { hindiVolatility } from '@/lib/estimate-language';
import { defaultRates, defaultTargetRatePerSqFt } from '@/engine/rates';
import type { Locale } from '@/lib/i18n';
import { projectPath } from '@/lib/project-path';
import { createProjectStore } from '@/lib/project-store';
import type { SavedProject } from '@/lib/saved-project';
import type { StageProgress } from '@/lib/project-progress';
import { getAuthPageHref } from '@/lib/tool-return';
import { saveProjectEstimate } from './actions';
import { SavedEstimateBudget, SavedEstimateMaterials, SavedEstimateNextSteps, SavedEstimateStages } from './saved-estimate-sections';
import { ProjectProgressPanel } from './project-progress-panel';
import { NewProjectEstimator } from './new-project-estimator';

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
  { key: 'brick_red', label: ['Brick', 'ईंट'] },
  { key: 'tile_ceramic', label: ['Ceramic tile', 'सिरेमिक टाइल'] },
  { key: 'paint_interior', label: ['Interior paint', 'अंदर का पेंट'] },
] as const;

export function ProjectEditor({ saved, startEditing = false, initialEstimate }: { saved?: SavedProject; startEditing?: boolean; initialEstimate?: { area: string; rate: string } }) {
  const { locale, l, t } = useLanguage();
  const router = useRouter();
  const [scopedStore] = useState(() => createProjectStore(saved?.draft));
  const { project, modifiers, overrides, estimate, setField, setModifier, setOverride, setDraft, setProject } = useStore(scopedStore);
  const [ready, setReady] = useState(Boolean(saved));
  const [showEstimator, setShowEstimator] = useState(!saved);
  const nameField = useRef<HTMLInputElement>(null);
  const estimateTrigger = useRef<HTMLButtonElement>(null);
  const [snapshot, setSnapshot] = useState(saved);
  const [editing, setEditing] = useState(!saved || startEditing);
  const [progress, setProgress] = useState<StageProgress[]>(saved?.draft.progress ?? []);
  const projectId = useRef(saved?.id);
  const [saving, setSaving] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<'preparing' | 'failed'>();
  const pdfOptions = useRef<HTMLDetailsElement>(null);
  const pdfTrigger = useRef<HTMLElement>(null);
  const [saveStatus, setSaveStatus] = useState<'invalid' | 'invalid-expense' | 'expired' | 'error' | 'conflict' | 'saved'>();
  const [expenseSaveStage, setExpenseSaveStage] = useState<string>();
  const saveMessages = {
    invalid: l("Add a project name and built-up area greater than zero.", "प्रोजेक्ट का नाम और शून्य से बड़ा निर्मित क्षेत्रफल भरें।"),
    'invalid-expense': l('Enter an amount for each new or edited expense before saving.', 'सहेजने से पहले हर नए या बदले हुए खर्च की राशि भरें।'),
    expired: l("Your session expired. Please sign in again.", "आपका सत्र समाप्त हो गया है। फिर से साइन इन करें।"),
    error: l("Could not save this estimate. Please try again.", "अनुमान सहेजा नहीं जा सका। फिर कोशिश करें।"),
    conflict: l("This project changed since you opened it. Open the latest saved version before making further edits.", "खोलने के बाद यह प्रोजेक्ट बदल गया है। आगे बदलाव करने से पहले इसका नया सहेजा हुआ संस्करण खोलें।"),
    saved: l("Changes saved to this project.", "बदलाव इसी प्रोजेक्ट में सहेज दिए गए हैं।"),
  };
  const lastSavedTotal = snapshot?.savedTotal;
  const canDownload = !saving && pdfStatus !== 'preparing' && project.builtUpAreaSqFt > 0 && Number.isFinite(estimate.projectTotal);
  const canSave = editing && !saving && saveStatus !== 'conflict';
  const areaUnit = l('sq ft', 'वर्ग फुट');
  const hasChanges = snapshot && (!shallow(project, snapshot.draft.project) || !shallow(modifiers, snapshot.draft.modifiers) || !shallow(overrides, snapshot.draft.overrides) || !shallow(progress, snapshot.draft.progress ?? []));
  const savedAt = snapshot?.revision && Number.isFinite(Date.parse(snapshot.revision)) ? snapshot.revision : null;
  const updatedDate = savedAt && new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    dateStyle: 'medium', timeZone: 'Asia/Kolkata',
  }).format(new Date(savedAt));
  const location = project.city.trim() || project.region?.trim();
  const buildingType = buildingTypeLabels[project.buildingType];
  const budget = { anchor: '#estimate-overview', label: l('Budget', 'बजट'), icon: CircleDollarSign };
  const stages = { anchor: '#estimate-stages', label: l('13 stages', '13 चरण'), icon: Layers3 };
  const materials = { anchor: '#estimate-materials', label: l('Materials', 'सामग्री'), icon: Package };
  const details = { anchor: '#project-details', label: l('Project details', 'प्रोजेक्ट की जानकारी'), icon: Building2 };
  const rates = { anchor: '#estimate-rates', label: l('Rates & allowances', 'दरें और अतिरिक्त खर्च'), icon: SlidersHorizontal };
  const tracker = { anchor: '#project-tracker', label: l('Stage tracker', 'चरण ट्रैकर'), icon: ClipboardList };
  const sections = saved ? [tracker, budget, stages, materials, details, rates] : [details, budget, rates, stages, materials];

  async function saveProject(expenseStage?: string) {
    if (!canSave) return;
    setExpenseSaveStage(expenseStage);
    const name = project.projectName.trim().slice(0, 120);
    if (!name || !Number.isFinite(project.builtUpAreaSqFt) || project.builtUpAreaSqFt <= 0) {
      setSaveStatus('invalid');
      return;
    }
    const incompleteExpense = progress.some((row) => {
      const savedExpenses = snapshot?.draft.progress?.find(({ key }) => key === row.key)?.expenses;
      return row.expenses.some((expense) => expense.amount === null
        && !savedExpenses?.some((savedExpense) => JSON.stringify(savedExpense) === JSON.stringify(expense)));
    });
    if (incompleteExpense) {
      setSaveStatus('invalid-expense');
      return;
    }
    const id = projectId.current ??= crypto.randomUUID();
    const draft = { project: { ...project, projectName: name }, modifiers, overrides, ...(progress.length > 0 && { progress }) };
    setSaving(true);
    setSaveStatus(undefined);
    try {
      const result = await saveProjectEstimate({ id, expectedRevision: snapshot?.revision, draft });
      setSaveStatus(result.status);
      if (result.status === 'saved') {
        setDraft(result.draft);
        setProgress(result.draft.progress ?? []);
        if (saved && !expenseStage) setEditing(false);
        setSnapshot({ id: result.id, revision: result.revision, savedTotal: result.total, draft: result.draft });
        if (!saved) router.replace(projectPath(result.id));
      }
    } catch {
      setSaveStatus('error');
    } finally {
      setSaving(false);
    }
  }

  function closePdfOptions() {
    if (pdfOptions.current) pdfOptions.current.open = false;
    pdfTrigger.current?.focus();
  }

  async function downloadPdf(language: Locale) {
    if (!canDownload) return;
    closePdfOptions();
    setPdfStatus('preparing');
    try {
      const { downloadEstimatePdf } = await import('@/lib/estimate-pdf');
      await downloadEstimatePdf(project, estimate, language, progress);
      setPdfStatus(undefined);
    } catch {
      setPdfStatus('failed');
    }
  }

  function restoreInputs() {
    if (snapshot) {
      setDraft(snapshot.draft);
      setProgress(snapshot.draft.progress ?? []);
    }
    setSaveStatus(undefined);
  }

  const estimator = showEstimator && <NewProjectEstimator
    initialArea={ready ? String(project.builtUpAreaSqFt) : initialEstimate?.area ?? ''}
    initialRate={ready ? String(project.targetRatePerSqFt ?? '') : initialEstimate?.rate ?? ''}
    onContinue={(area, rate) => {
      setProject({ builtUpAreaSqFt: area, targetRatePerSqFt: rate, ...(!ready && { projectName: '', city: '', region: '', plotAreaSqFt: 0 }) });
      setShowEstimator(false);
      setReady(true);
      setSaveStatus(undefined);
      requestAnimationFrame(() => {
        if (ready) estimateTrigger.current?.focus();
        else if (window.location.hash === '#estimate-rates') document.getElementById('estimate-rates')?.scrollIntoView();
        else nameField.current?.focus();
      });
    }}
    onCancel={() => {
      if (!ready) router.replace('/dashboard#saved-projects');
      else {
        setShowEstimator(false);
        requestAnimationFrame(() => estimateTrigger.current?.focus());
      }
    }}
  />;

  return (
    <div className={`buildspace-home saved-estimate-page${saved ? '' : ' new-estimate-page'}`}>
      {estimator}
      {ready && <>
      {saved && (
        <Link href="/dashboard#saved-projects" className="estimate-back">
          <ArrowLeft size={16} aria-hidden="true" />{l('Back to saved projects', 'सहेजे गए प्रोजेक्ट पर लौटें')}
        </Link>
      )}
      <header className="estimate-masthead">
        <div className="min-w-0">
          <div className="estimate-kicker">{saved ? l('Saved estimate', 'सहेजा गया अनुमान') : t('newProject')}</div>
          <h1 id="project-editor-heading" className="mt-3 break-words text-4xl font-semibold text-paper">{saved ? (project.projectName.trim() || snapshot?.draft.project.projectName) : l('Plan your estimate', 'अपना अनुमान बनाएँ')}</h1>
          {!saved && <p className="new-estimate-intro">{l('Enter your project details and review the construction costs before saving.', 'प्रोजेक्ट की जानकारी भरें और सहेजने से पहले निर्माण की लागत देखें।')}</p>}
          {saved && <ul className="estimate-project-meta">
            {location && <li><MapPin size={15} aria-hidden="true" />{location}</li>}
            <li><Building2 size={15} aria-hidden="true" />{l(buildingType[0], buildingType[1])}</li>
            {savedAt && updatedDate && <li><CalendarDays size={15} aria-hidden="true" />{l('Saved', 'सहेजा गया')} <time dateTime={savedAt}>{updatedDate}</time></li>}
            {hasChanges && <li className="estimate-draft-status">{l('Unsaved changes', 'बदलाव सहेजे नहीं गए')}</li>}
          </ul>}
        </div>
        <div id="project-edit-actions" tabIndex={-1} className={`estimate-actions${saved ? ' estimate-actions-saved' : ''}`}>
          {saved && <button type="button" className="estimate-button" disabled={saving} onClick={() => {
            if (editing) restoreInputs();
            setEditing(!editing);
          }}>
            {editing ? <X size={16} aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
            {editing ? l('Cancel edits', 'बदलाव रद्द करें') : l('Edit project', 'प्रोजेक्ट संपादित करें')}
          </button>}
          <button type="button" onClick={() => void saveProject()} disabled={!canSave} className="estimate-button estimate-button-primary">
            <Save size={16} aria-hidden="true" />
            {saving ? t('saving') : snapshot ? l('Save changes', 'बदलाव सहेजें') : l('Save estimate', 'अनुमान सहेजें')}
          </button>
          {saved ? (
            <details
              ref={pdfOptions}
              className="estimate-pdf-options"
              onBlur={(event) => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && event.currentTarget.open) closePdfOptions();
              }}
            >
              <summary
                ref={pdfTrigger}
                className="estimate-button estimate-pdf-trigger"
                aria-disabled={!canDownload}
                aria-busy={pdfStatus === 'preparing'}
                onClick={(event) => { if (!canDownload) event.preventDefault(); }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{pdfStatus === 'preparing' ? l('Preparing PDF…', 'PDF बन रही है…') : l('Download PDF', 'PDF डाउनलोड करें')}</span>
                <ChevronDown size={14} className="estimate-pdf-chevron" aria-hidden="true" />
              </summary>
              <div className="estimate-pdf-popover">
                <p>{l('PDF language', 'PDF की भाषा')}</p>
                <button type="button" lang="en" disabled={!canDownload} onClick={() => downloadPdf('en')}>English</button>
                <button type="button" lang="hi" disabled={!canDownload} onClick={() => downloadPdf('hi')}>हिंदी</button>
              </div>
            </details>
          ) : (
            <button
              type="button"
              ref={estimateTrigger}
              onClick={() => setShowEstimator(true)}
              disabled={!canSave}
              className="estimate-button"
            >
              <Calculator size={16} aria-hidden="true" />{l('Edit area & rate', 'क्षेत्रफल और दर बदलें')}
            </button>
          )}
        </div>
      </header>
      <dl className="estimate-totals" aria-label={l('Estimate summary', 'अनुमान का सारांश')}>
        <div className="estimate-total">
          <dt>{l('Total estimated cost', 'कुल अनुमानित लागत')}</dt>
          <dd>
            {formatCurrency(estimate.projectTotal)}
            <span className="estimate-basis">{project.targetRatePerSqFt ? l('Target-rate estimate', 'लक्ष्य दर पर आधारित') : l('Item-rate estimate', 'मदवार दरों पर आधारित')}</span>
          </dd>
        </div>
        <div className="estimate-metric">
          <dt>{l('Cost per sq ft', 'प्रति वर्ग फुट लागत')}</dt>
          <dd>{formatCurrency(estimate.perSqFt)} <span>/ {areaUnit}</span></dd>
        </div>
        <div className="estimate-metric">
          <dt>{l('Built-up area', 'निर्मित क्षेत्रफल')}</dt>
          <dd>{project.builtUpAreaSqFt.toLocaleString('en-IN')} <span>{areaUnit}</span></dd>
        </div>
      </dl>
      {saveStatus && (
        <div className="estimate-message mb-5 max-w-2xl rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-paper" role={saveStatus === 'saved' ? 'status' : 'alert'}>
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
        <p className="estimate-message mb-5 max-w-2xl rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-paper" role="alert">
          {l('The estimate PDF could not be downloaded. Try again.', 'अनुमान की PDF डाउनलोड नहीं हो सकी। फिर कोशिश करें।')}
        </p>
      )}

      <nav className="estimate-section-nav" aria-label={l('Estimate sections', 'अनुमान के भाग')}>
        {sections.map(({ anchor, label, icon: Icon }) => (
          <a key={anchor} href={anchor}><Icon size={16} aria-hidden="true" />{label}</a>
        ))}
      </nav>
      {saved && <ProjectProgressPanel projectId={saved.id} stages={estimate.stages} progress={progress} savedProgress={snapshot?.draft.progress ?? []} editing={editing} saving={saving}
        canSave={canSave && Boolean(hasChanges)} onSave={(stageKey) => void saveProject(stageKey)}
        saveFeedback={expenseSaveStage && saveStatus ? { stageKey: expenseSaveStage, text: saveMessages[saveStatus], success: saveStatus === 'saved' } : undefined}
        onEdit={() => setEditing(true)} onChange={(rows) => { setProgress(rows); if (saveStatus !== 'conflict') setSaveStatus(undefined); }} />}
      {saved && (
        <div className="estimate-review-layout">
          <div className="estimate-review-main">
            <SavedEstimateBudget estimate={estimate} savedTotal={lastSavedTotal} />
            <SavedEstimateStages stages={estimate.stages} />
          </div>
          <div className="estimate-review-sidebar">
            <SavedEstimateMaterials bom={estimate.bom} />
            <SavedEstimateNextSteps />
          </div>
        </div>
      )}

      <fieldset aria-labelledby="project-editor-heading" className="min-w-0" disabled={saving || !editing} onChangeCapture={() => { if (saveStatus === 'saved') setSaveStatus(undefined); }}>
        <div className={saved ? 'estimate-edit-section' : 'estimate-review-layout'}>
          <div id="project-details" tabIndex={-1} className="estimate-panel space-y-6 rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-soft">
            <div className="estimate-panel-heading">
              <h2>{l('Project details', 'प्रोजेक्ट की जानकारी')}</h2>
              {saved && <button type="button" onClick={restoreInputs} disabled={!canSave || !hasChanges} className="estimate-restore estimate-inline-action">
                <RotateCcw size={16} aria-hidden="true" />{l('Restore saved values', 'सहेजी गई जानकारी वापस लाएँ')}
              </button>}
            </div>
            {saved && editing && <a className="estimate-inline-action" href="#project-tracker">
              <ClipboardList size={16} aria-hidden="true" />{l('Edit 13-stage expenses', '13 चरणों के खर्च संपादित करें')}
            </a>}
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block text-sm text-slate-200 md:col-span-2">
                {l("Project name", "प्रोजेक्ट का नाम")}
                <input
                  ref={nameField}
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

              {saved && <label className="block text-sm text-slate-200">
                {l("Region", "क्षेत्र")}
                <input
                  value={project.region ?? ''}
                  onChange={(event) => setField('region', event.target.value)}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
                />
              </label>}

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

              {saved && <label className="block text-sm text-slate-200">
                {l("Plot area (sq ft)", "प्लॉट का क्षेत्रफल (वर्ग फुट)")}
                <input
                  type="number"
                  min={0}
                  value={project.plotAreaSqFt || ''}
                  onChange={(event) => setField('plotAreaSqFt', Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper outline-none transition focus:border-brass/60"
                />
              </label>}

              {saved && <><label className="block text-sm text-slate-200">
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
                    `The default target is ${formatCurrency(defaultTargetRatePerSqFt)} per sq ft. The item-rate estimate is ${formatCurrency(estimate.itemRatePerSqFt)} per sq ft with allowances. Clear the target to use item rates.`,
                    `डिफ़ॉल्ट लक्ष्य ${formatCurrency(defaultTargetRatePerSqFt)} प्रति वर्ग फुट है। अतिरिक्त खर्चों सहित मदवार दरों से अनुमान ${formatCurrency(estimate.itemRatePerSqFt)} प्रति वर्ग फुट है। मदवार अनुमान अपनाने के लिए लक्ष्य खाली छोड़ें।`,
                  )}
                </span>
              </label></>}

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

          {!saved && <SavedEstimateBudget estimate={estimate} />}
        </div>

        <div id="estimate-rates" tabIndex={-1} className="estimate-panel estimate-rate-panel mt-8 scroll-mt-24 rounded-[28px] border border-white/10 bg-slate-950/70 p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-paper">{l('Rates & allowances', 'दरें और अतिरिक्त खर्च')}</h2>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{locale === 'hi' ? hindiVolatility[modifiers.rateVolatility] : modifiers.rateVolatility}</div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {materialOverrides.map(({ key, label }) => (
              <label key={key} className="estimate-rate-field block rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
                {l(label[0], label[1])}
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={overrides[key] ?? materialDefaults[key] ?? 0}
                  onChange={(event) => setOverride(key, Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-paper outline-none transition focus:border-brass/60"
                />
              </label>
            ))}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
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
      {!saved && <div className="estimate-review-layout estimate-edit-section">
        <SavedEstimateStages stages={estimate.stages} />
        <SavedEstimateMaterials bom={estimate.bom} />
      </div>}
      </>}
    </div>
  );
}
