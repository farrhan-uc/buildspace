'use client';

import { useState } from 'react';
import { ArrowUp, ChevronDown, Download, Pencil } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import type { StageResult } from '@/engine';
import { downloadCsv } from '@/lib/download-csv';
import { estimateStageName } from '@/lib/estimate-language';
import { costCategories, expenseCategoryLabel, getStageProgressRows, maxStageAmount, progressStatusLabel, stageAmount, summarizeStageCategories, type StageProgress } from '@/lib/project-progress';

import { StageAttachments } from './stage-attachments';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const displayMoney = (value: number | null) => value === null ? '—' : rupees.format(value);
const spreadsheetText = (value: string) => /^[\s]*[=+@\-\t\r]/.test(value) ? `'${value}` : value;

type Props = {
  projectId: string;
  stages: StageResult[];
  savedProgress: StageProgress[];
  progress: StageProgress[];
  editing: boolean;
  saving: boolean;
  onEdit: () => void;
  onChange: (rows: StageProgress[]) => void;
};

export function ProjectProgressPanel({ projectId, stages, progress, savedProgress, editing, saving, onEdit, onChange }: Props) {
  const { l, locale } = useLanguage();
  const [openStage, setOpenStage] = useState<string>();
  const [editStage, setEditStage] = useState<string>();
  const rows = getStageProgressRows(stages, progress);
  const plannedRows = rows.map(({ row, planned, plannedCategories }) => ({ ...row, plannedCost: planned, plannedCategories }));
  const categoryTotals = summarizeStageCategories(rows);
  const logged = rows.filter(({ actual }) => actual !== null);
  const total = (key: 'planned' | 'actual' | 'variance', data = rows) => data.reduce((sum, entry) => sum + Math.round((entry[key] ?? 0) * 100), 0) / 100;

  function update(key: string, patch: Partial<StageProgress>) {
    onChange(plannedRows.map((row) => row.key === key ? { ...row, ...patch } : row));
  }

  function exportProgress() {
    const lines = rows.flatMap(({ row, stage, planned, actual, variance, plannedCategories, expenseCategories }, index) => {
      const common = {
        [l('Stage number', 'चरण संख्या')]: index + 1,
        [l('Stage', 'चरण')]: spreadsheetText(row.title || estimateStageName(stage, locale)),
        [l('Status', 'स्थिति')]: progressStatusLabel(row.status, locale),
        [l('Responsible', 'ज़िम्मेदार')]: spreadsheetText(row.owner),
        [l('Planned finish', 'तय समाप्ति')]: row.plannedFinish,
        [l('Actual finish', 'वास्तविक समाप्ति')]: row.actualFinish,
      };
      return [undefined, ...row.expenses].map((expense) => ({
        ...common,
        [l('Record', 'रिकॉर्ड')]: expense ? l('Expense', 'खर्च') : l('Stage summary', 'चरण सारांश'),
        [l('Planned INR', 'योजना रुपये')]: expense ? '' : planned,
        [l('Actual INR', 'वास्तविक रुपये')]: expense ? '' : actual ?? '',
        [l('Variance INR', 'अंतर रुपये')]: expense ? '' : variance ?? '',
        [l('Estimated material INR', 'अनुमानित सामग्री रुपये')]: expense ? '' : plannedCategories.materials,
        [l('Estimated labour INR', 'अनुमानित मज़दूरी रुपये')]: expense ? '' : plannedCategories.labour,
        [l('Estimated other INR', 'अनुमानित अन्य रुपये')]: expense ? '' : plannedCategories.other,
        [l('Recorded material INR', 'दर्ज सामग्री रुपये')]: expense ? '' : expenseCategories.materials,
        [l('Recorded labour INR', 'दर्ज मज़दूरी रुपये')]: expense ? '' : expenseCategories.labour,
        [l('Recorded other INR', 'दर्ज अन्य रुपये')]: expense ? '' : expenseCategories.other,
        [l('Expense date', 'खर्च की तारीख')]: expense?.date ?? '',
        [l('Expense type', 'खर्च का प्रकार')]: expense ? expenseCategoryLabel(expense.category, locale) : '',
        [l('Expense amount INR', 'खर्च की राशि रुपये')]: expense?.amount ?? '',
        [l('Expense remark', 'खर्च की टिप्पणी')]: expense ? spreadsheetText(expense.note) : '',
        [l('Scope', 'काम का दायरा')]: expense ? '' : spreadsheetText(row.scope),
        [l('Notes', 'नोट्स')]: expense ? '' : spreadsheetText(row.notes),
      }));
    });
    downloadCsv(`buildspace-stage-tracker-${locale}.csv`, lines, locale === 'hi');
  }

  return (
    <section id="project-tracker" className="estimate-panel project-tracker" tabIndex={-1} aria-labelledby="project-tracker-heading">
      <header className="tracker-header">
        <div>
          <h2 id="project-tracker-heading">{l('13-stage project tracker', '13 चरणों का प्रोजेक्ट ट्रैकर')}</h2>
          <p>{l('Compare estimated and actual costs. Open a stage to see its photos and receipts.', 'अनुमान और वास्तविक खर्च की तुलना करें। तस्वीरें और रसीदें देखने के लिए चरण खोलें।')}</p>
        </div>
        <button type="button" className="estimate-button" onClick={exportProgress} disabled={saving}><Download size={16} aria-hidden="true" />{l('Download tracker CSV', 'ट्रैकर CSV डाउनलोड करें')}</button>
      </header>
      <dl className="tracker-metrics">
        <div><dt>{l('Estimated stage costs', 'चरणों की अनुमानित लागत')}</dt><dd>{displayMoney(total('planned'))}</dd></div>
        <div><dt>{l('Actual recorded', 'दर्ज वास्तविक खर्च')}</dt><dd>{displayMoney(logged.length ? total('actual') : null)}</dd></div>
        <div><dt>{l('Difference on recorded stages', 'दर्ज खर्च वाले चरणों का अंतर')}</dt><dd>{displayMoney(logged.length ? total('variance', logged) : null)}</dd></div>
      </dl>
      <p className="tracker-context">{l('Difference is actual minus estimated, before project allowances.', 'अंतर वास्तविक खर्च में से अनुमानित लागत घटाने पर निकलता है। प्रोजेक्ट के अतिरिक्त खर्च अलग हैं।')}</p>
      <div className="tracker-category-comparison">
        <h3 id="tracker-category-heading">{l('Estimate vs Actual by expense type', 'खर्च के प्रकार के अनुसार अनुमान और वास्तविक लागत')}</h3>
        <table aria-labelledby="tracker-category-heading">
          <thead><tr>
            <th scope="col">{l('Expense type', 'खर्च का प्रकार')}</th>
            <th scope="col">{l('Estimated', 'अनुमानित')}</th>
            <th scope="col">{l('Recorded expenses', 'दर्ज खर्च')}</th>
          </tr></thead>
          <tbody>{categoryTotals.map(({ category, planned, actual }) => <tr key={category}>
            <th scope="row">{expenseCategoryLabel(category, locale)}</th>
            <td>{displayMoney(planned)}</td><td>{displayMoney(actual)}</td>
          </tr>)}</tbody>
        </table>
        <p className="tracker-context">{l('Category totals use expense entries. Manually entered stage totals stay in Actual.', 'श्रेणी के कुल दर्ज खर्चों पर आधारित हैं। हाथ से भरी चरण लागत वास्तविक लागत में रहती है।')}</p>
      </div>
      <div className="tracker-stages">
        {rows.map(({ row, stage, planned, actual, variance, expenseCategories }, index) => {
          const name = row.title || estimateStageName(stage, locale);
          const open = openStage === row.key;
          const activeEdit = editing && editStage === row.key;
          const contentId = `tracker-detail-${row.key}`;
          return <article key={row.key} className="tracker-stage">
            <div className="tracker-stage-row">
              <button type="button" className="tracker-stage-toggle" aria-expanded={open} aria-controls={contentId} onClick={() => setOpenStage(open ? undefined : row.key)}>
                <span className="estimate-stage-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span>{name}</span><ChevronDown size={16} aria-hidden="true" />
              </button>
              <dl className="tracker-stage-costs">
                <div><dt>{l('Estimated', 'अनुमानित')}</dt><dd>{displayMoney(planned)}</dd></div>
                <div><dt>{l('Actual', 'वास्तविक')}</dt><dd>{displayMoney(actual)}</dd></div>
                <div><dt>{l('Difference', 'अंतर')}</dt><dd data-over={variance !== null && variance > 0}>{displayMoney(variance)}</dd></div>
              </dl>
              <button type="button" className="estimate-inline-action tracker-stage-edit" aria-label={l(`Edit ${name}`, `${name} संपादित करें`)} disabled={saving} onClick={() => { onEdit(); setEditStage(row.key); setOpenStage(row.key); }}>
                <Pencil size={16} aria-hidden="true" />{l('Edit', 'संपादित करें')}
              </button>
            </div>
            <dl className="tracker-stage-category-totals" aria-label={l(`Recorded expenses for ${name}`, `${name} के दर्ज खर्च`)}>
              {costCategories.map((category) => <div key={category}><dt>{expenseCategoryLabel(category, locale)}</dt><dd>{displayMoney(expenseCategories[category])}</dd></div>)}
            </dl>
            <div id={contentId} hidden={!open}>
              {open && <div className="tracker-stage-body">
                {activeEdit && <fieldset className="tracker-actual-form" disabled={saving}>
                  <label>{l('Actual cost (₹)', 'वास्तविक लागत (₹)')}<input type="number" min="0" max={maxStageAmount} step="0.01" value={row.actualCost ?? ''} onChange={(event) => update(row.key, { actualCost: stageAmount(event.target.valueAsNumber) })} /></label>
                  <p className="tracker-context">{l('Leave blank to use the total of the expenses below.', 'खाली छोड़ने पर नीचे दर्ज खर्चों का कुल इस्तेमाल होगा।')}</p>
                  <a className="estimate-inline-action" href="#project-edit-actions">{l('Go to Save changes', 'बदलाव सहेजने पर जाएँ')}<ArrowUp size={15} aria-hidden="true" /></a>
                </fieldset>}
                <StageAttachments projectId={projectId} row={row} savedExpenses={savedProgress.find(({ key }) => key === row.key)?.expenses ?? []}
                  editing={activeEdit} saving={saving} onExpenses={(expenses) => update(row.key, { expenses })} />
              </div>}
            </div>
          </article>;
        })}
      </div>
    </section>
  );
}
