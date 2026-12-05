'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Download, HardHat, Search, Store, X } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import type { BillOfMaterials, EstimateResult, StageResult } from '@/engine';
import { downloadCsv } from '@/lib/download-csv';
import { estimateItemName, estimateStageName } from '@/lib/estimate-language';
import { getEstimateCostBreakdown } from '@/lib/estimate-summary';
import { ProjectLineItems } from './project-line-items';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const preciseCurrency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function SavedEstimateBudget({ estimate, savedTotal }: { estimate: EstimateResult; savedTotal?: number | null }) {
  const { l } = useLanguage();
  const { material, labour, allowances } = getEstimateCostBreakdown(estimate);
  const rows = [
    { key: 'material', label: l('Materials', 'सामग्री'), value: material },
    { key: 'labour', label: l('Labour', 'मज़दूरी'), value: labour },
    { key: 'allowances', label: estimate.modifiers.gstPercent
      ? l('GST, profit and contingency', 'जीएसटी, मुनाफ़ा और आकस्मिक खर्च')
      : l('Profit and contingency', 'मुनाफ़ा और आकस्मिक खर्च'), value: allowances },
  ];
  const showChart = estimate.projectTotal > 0 && rows.every(({ value }) => Number.isFinite(value) && value >= 0);

  return (
    <section id="estimate-overview" tabIndex={-1} className="estimate-panel estimate-budget" aria-labelledby="estimate-budget-heading">
      <div className="estimate-section-heading">
        <h2 id="estimate-budget-heading">{l('Budget breakdown', 'बजट का विवरण')}</h2>
        <a href="#estimate-rates" className="estimate-inline-action">{l('Edit rates', 'दरें बदलें')}<ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
      {showChart && <div className="estimate-budget-bar" aria-hidden="true">
        {rows.filter(({ value }) => value > 0).map(({ key, value }) => <span key={key} className={`estimate-budget-${key}`} style={{ flexGrow: value }} />)}
      </div>}
      <dl className="estimate-budget-list">
        {rows.map(({ key, label, value }) => (
          <div key={key}>
            <dt><span className={`estimate-budget-swatch estimate-budget-${key}`} aria-hidden="true" />{label}</dt>
            <dd>{preciseCurrency.format(value)}</dd>
          </div>
        ))}
      </dl>
      {savedTotal != null && savedTotal !== estimate.projectTotal && <p className="estimate-last-total">
        {l('Last saved total', 'पिछली सहेजी गई लागत')} <strong>{currency.format(savedTotal)}</strong>
      </p>}
    </section>
  );
}

const normalizeSearch = (value: string) => value.normalize('NFC').toLowerCase();

export function SavedEstimateStages({ stages }: { stages: StageResult[] }) {
  const { l, locale } = useLanguage();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('sequence');
  const needle = normalizeSearch(query.trim());
  const visible = stages.map((stage, index) => ({ stage, index })).filter(({ stage }) => !needle || [
    stage.name, estimateStageName(stage, 'hi'), ...stage.items.flatMap((item) => [item.name, estimateItemName(item, 'hi')]),
  ].some((name) => normalizeSearch(name).includes(needle)));
  if (sort === 'cost') visible.sort((a, b) => b.stage.subtotal - a.stage.subtotal);

  return (
    <section id="estimate-stages" tabIndex={-1} className="estimate-panel estimate-stages-panel" aria-labelledby="estimate-stages-heading">
      <div className="estimate-section-heading">
        <h2 id="estimate-stages-heading">{l('Stage estimate', 'चरणवार अनुमान')}</h2>
        <p className="estimate-stage-count" role="status">
          {needle ? l(`${visible.length} of ${stages.length} stages`, `${stages.length} में से ${visible.length} चरण`) : l(`${stages.length} stages`, `${stages.length} चरण`)}
        </p>
      </div>
      <div className="estimate-stage-tools">
        <div className="estimate-stage-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            aria-label={l('Search stages or line items', 'चरण या मद खोजें')} placeholder={l('Search stages or line items', 'चरण या मद खोजें')} />
        </div>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label={l('Sort stages', 'चरण क्रम बदलें')}>
          <option value="sequence">{l('Construction order', 'निर्माण क्रम')}</option>
          <option value="cost">{l('Highest cost first', 'सबसे अधिक खर्च पहले')}</option>
        </select>
      </div>
      {visible.length ? (
        <ul className="estimate-stage-list">
          {visible.map(({ stage, index }) => (
            <li key={stage.stageKey} className="estimate-stage-entry">
              <div className="estimate-stage-main">
                <span className="estimate-stage-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className="estimate-stage-title">
                  <h3>{estimateStageName(stage, locale)}</h3>
                  <p>{l('Range', 'लागत सीमा')} {currency.format(stage.range.min)} – {currency.format(stage.range.max)}</p>
                </div>
                <strong className="estimate-stage-amount">{currency.format(stage.subtotal)}</strong>
              </div>
              <ProjectLineItems items={stage.items} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="estimate-stage-empty">
          <p>{l('No matching stages or line items.', 'कोई मिलता हुआ चरण या मद नहीं मिला।')}</p>
          <button type="button" className="estimate-inline-action" onClick={() => setQuery('')}><X size={15} aria-hidden="true" />{l('Clear search', 'खोज हटाएँ')}</button>
        </div>
      )}
    </section>
  );
}

const materials = [
  { key: 'cementBags', en: 'Cement', hi: 'सीमेंट', unit: ['bags', 'बैग'] },
  { key: 'steelKg', en: 'Steel', hi: 'स्टील', unit: ['kg', 'किलो'] },
  { key: 'sandCft', en: 'Sand', hi: 'रेत', unit: ['cu ft', 'घन फुट'] },
  { key: 'aggregateCft', en: 'Aggregate', hi: 'गिट्टी', unit: ['cu ft', 'घन फुट'] },
  { key: 'bricksNos', en: 'Bricks', hi: 'ईंटें', unit: ['pcs', 'नग'] },
] as const satisfies readonly { key: keyof BillOfMaterials; en: string; hi: string; unit: readonly [string, string] }[];

export function SavedEstimateMaterials({ bom }: { bom: BillOfMaterials }) {
  const { l, locale } = useLanguage();
  const rows = materials.map(({ key, en, hi, unit }) => ({ key, name: l(en, hi), amount: bom[key], unit: l(unit[0], unit[1]) }));

  function exportMaterials() {
    downloadCsv(`buildspace-materials-${locale}.csv`, rows.map(({ name, amount, unit }) => ({
      [l('Material', 'सामग्री')]: name,
      [l('Quantity', 'मात्रा')]: amount,
      [l('Unit', 'इकाई')]: unit,
    })), locale === 'hi');
  }

  return (
    <section id="estimate-materials" tabIndex={-1} className="estimate-panel estimate-materials" aria-labelledby="estimate-materials-heading">
      <h2 id="estimate-materials-heading">{l('Material quantities', 'निर्माण सामग्री की मात्रा')}</h2>
      <dl className="estimate-material-list">
        {rows.map(({ key, name, amount, unit }) => (
          <div key={key}><dt>{name}</dt><dd>{quantity.format(amount)} <span>{unit}</span></dd></div>
        ))}
      </dl>
      <button type="button" className="estimate-button" onClick={exportMaterials}>
        <Download size={16} aria-hidden="true" />{l('Export materials CSV', 'सामग्री की CSV डाउनलोड करें')}
      </button>
    </section>
  );
}

export function SavedEstimateNextSteps() {
  const { l } = useLanguage();
  return (
    <nav className="estimate-panel estimate-next-steps" aria-label={l('Project resources', 'प्रोजेक्ट संसाधन')}>
      <Link href="/suppliers"><Store size={17} aria-hidden="true" /><span>{l('Find material suppliers', 'सामग्री विक्रेता खोजें')}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
      <Link href="/service-providers"><HardHat size={17} aria-hidden="true" /><span>{l('Find contractors and trades', 'ठेकेदार और कारीगर खोजें')}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
    </nav>
  );
}
