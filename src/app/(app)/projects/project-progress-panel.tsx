'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Download, Pencil, Plus, X } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import type { StageResult } from '@/engine';
import { downloadCsv } from '@/lib/download-csv';
import { estimateStageName } from '@/lib/estimate-language';
import { expenseCategories, getStageProgressRows, maxStageAmount, maxStageExpenses, progressStatuses, progressStatusLabel, stageAmount, type Expense, type StageProgress } from '@/lib/project-progress';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const displayMoney = (value: number | null) => value === null ? '—' : rupees.format(value);
const spreadsheetText = (value: string) => /^[\s]*[=+@\-\t\r]/.test(value) ? `'${value}` : value;

type Props = {
  stages: StageResult[];
  progress: StageProgress[];
  editing: boolean;
  saving: boolean;
  onEdit: () => void;
  onChange: (rows: StageProgress[]) => void;
};

export function ProjectProgressPanel({ stages, progress, editing, saving, onEdit, onChange }: Props) {
  const { l, locale } = useLanguage();
  const [filter, setFilter] = useState('all');
  const rows = getStageProgressRows(stages, progress);
  const plannedRows = rows.map(({ row, planned }) => ({ ...row, plannedCost: row.plannedCost ?? planned }));
  const logged = rows.filter(({ actual }) => actual !== null);
  const completed = rows.filter(({ row }) => row.status === 'completed').length;
  const total = (key: 'planned' | 'actual' | 'variance', data = rows) => data.reduce((sum, entry) => sum + Math.round((entry[key] ?? 0) * 100), 0) / 100;
  const categories = { materials: l('Materials', 'सामग्री'), labour: l('Labour', 'मज़दूरी'), equipment: l('Equipment', 'उपकरण'), other: l('Other', 'अन्य') };

  function update(key: string, patch: Partial<StageProgress>) {
    onChange(plannedRows.map((row) => row.key === key ? { ...row, ...patch } : row));
  }

  function move(index: number, direction: number) {
    const next = index + direction;
    if (next < 0 || next >= plannedRows.length) return;
    const reordered = [...plannedRows];
    [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
    onChange(reordered);
  }

  function exportProgress() {
    const lines = rows.flatMap(({ row, stage, planned, actual, variance }, index) => {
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
        [l('Expense date', 'खर्च की तारीख')]: expense?.date ?? '',
        [l('Category', 'श्रेणी')]: expense ? categories[expense.category] : '',
        [l('Expense INR', 'खर्च रुपये')]: expense?.amount ?? '',
        [l('Scope', 'काम का दायरा')]: expense ? '' : spreadsheetText(row.scope),
        [l('Notes', 'नोट्स')]: spreadsheetText(expense ? expense.note : row.notes),
      }));
    });
    downloadCsv(`buildspace-stage-tracker-${locale}.csv`, lines, locale === 'hi');
  }

  return (
    <section id="project-tracker" className="estimate-panel project-tracker" tabIndex={-1} aria-labelledby="project-tracker-heading">
      <header className="tracker-header">
        <div>
          <h2 id="project-tracker-heading">{l('13-stage project tracker', '13 चरणों का प्रोजेक्ट ट्रैकर')}</h2>
          <p>{l('Plan each stage, record site updates, and compare the budget with logged expenses.', 'हर चरण की योजना बनाएँ, साइट की जानकारी दर्ज करें और बजट की तुलना वास्तविक खर्च से करें।')}</p>
        </div>
        <div className="tracker-actions">
          {!editing && <button type="button" className="estimate-button" onClick={onEdit}><Pencil size={16} aria-hidden="true" />{l('Edit tracker', 'ट्रैकर संपादित करें')}</button>}
          <button type="button" className="estimate-button" onClick={exportProgress} disabled={saving}><Download size={16} aria-hidden="true" />{l('Download tracker CSV', 'ट्रैकर CSV डाउनलोड करें')}</button>
        </div>
      </header>
      <dl className="tracker-metrics">
        <div><dt>{l('Stages completed', 'पूरे हुए चरण')}</dt><dd>{completed} / {rows.length}</dd></div>
        <div><dt>{l('Planned stage costs', 'चरणों का तय बजट')}</dt><dd>{displayMoney(total('planned'))}</dd></div>
        <div><dt>{l('Actual logged', 'दर्ज वास्तविक खर्च')}</dt><dd>{displayMoney(logged.length ? total('actual') : null)}</dd></div>
        <div><dt>{l('Variance on logged stages', 'दर्ज खर्च वाले चरणों का अंतर')}</dt><dd>{displayMoney(logged.length ? total('variance', logged) : null)}</dd></div>
      </dl>
      <p className="tracker-context">{l('Stage budgets use direct costs before project allowances. Variance is actual logged minus planned. Work in progress can still incur more costs.', 'चरण बजट में प्रोजेक्ट के अतिरिक्त खर्च शामिल नहीं हैं। अंतर दर्ज वास्तविक खर्च में से तय बजट घटाने पर निकलता है। जारी काम का खर्च बढ़ सकता है।')}</p>
      <label className="tracker-filter">{l('Stage status', 'चरण की स्थिति')}
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">{l('All stages', 'सभी चरण')}</option>
          {progressStatuses.map((value) => <option key={value} value={value}>{progressStatusLabel(value, locale)}</option>)}
        </select>
      </label>
      {rows.every(({ row }) => filter !== 'all' && row.status !== filter) && <p role="status">{l('No stages match this status.', 'इस स्थिति में कोई चरण नहीं है।')}</p>}
      <div className="tracker-stages">
        {rows.map(({ row, stage, planned, actual, variance }, index) => (
          <details key={row.key} hidden={filter !== 'all' && row.status !== filter} className="tracker-stage">
            <summary>
              <span className="estimate-stage-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className="tracker-stage-name"><strong>{row.title || estimateStageName(stage, locale)}</strong><span data-status={row.status}>{progressStatusLabel(row.status, locale)}</span></span>
              <span className="tracker-stage-cost"><span>{l('Plan', 'योजना')} {displayMoney(planned)}</span><strong>{l('Actual', 'वास्तविक')} {displayMoney(actual)}</strong></span>
              <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <div className="tracker-stage-body">
              <p className="tracker-context">{l('Variance', 'अंतर')} <strong>{displayMoney(variance)}</strong></p>
              {editing ? <fieldset className="tracker-fields" disabled={saving} aria-label={l('Stage details', 'चरण की जानकारी')}>
                <label>{l('Stage name', 'चरण का नाम')}<input value={row.title} placeholder={estimateStageName(stage, locale)} maxLength={100} onChange={(event) => update(row.key, { title: event.target.value })} /></label>
                <label>{l('Status', 'स्थिति')}<select value={row.status} onChange={(event) => update(row.key, { status: event.target.value as StageProgress['status'] })}>{progressStatuses.map((value) => <option value={value} key={value}>{progressStatusLabel(value, locale)}</option>)}</select></label>
                <label>{l('Contractor or owner', 'ठेकेदार या ज़िम्मेदार')}<input value={row.owner} maxLength={100} onChange={(event) => update(row.key, { owner: event.target.value })} /></label>
                <label>{l('Planned cost (₹)', 'तय लागत (₹)')}<input type="number" min="0" max={maxStageAmount} step="0.01" value={row.plannedCost ?? ''} placeholder={String(planned)} onChange={(event) => update(row.key, { plannedCost: stageAmount(event.target.valueAsNumber) })} /></label>
                <label>{l('Planned finish', 'तय समाप्ति')}<input type="date" value={row.plannedFinish} onChange={(event) => update(row.key, { plannedFinish: event.target.value })} /></label>
                <label>{l('Actual finish', 'वास्तविक समाप्ति')}<input type="date" value={row.actualFinish} onChange={(event) => update(row.key, { actualFinish: event.target.value })} /></label>
                <label className="tracker-wide">{l('Work scope', 'काम का दायरा')}<textarea value={row.scope} maxLength={400} rows={2} onChange={(event) => update(row.key, { scope: event.target.value })} /></label>
                <label className="tracker-wide">{l('Site notes and blockers', 'साइट नोट्स और रुकावटें')}<textarea value={row.notes} maxLength={1200} rows={3} onChange={(event) => update(row.key, { notes: event.target.value })} /></label>
                <div className="tracker-actions tracker-wide">
                  <button type="button" className="estimate-inline-action" disabled={index === 0 || filter !== 'all'} onClick={() => move(index, -1)}><ArrowUp size={15} aria-hidden="true" />{l('Move earlier', 'पहले करें')}</button>
                  <button type="button" className="estimate-inline-action" disabled={index === rows.length - 1 || filter !== 'all'} onClick={() => move(index, 1)}><ArrowDown size={15} aria-hidden="true" />{l('Move later', 'बाद में करें')}</button>
                </div>
              </fieldset> : <dl className="tracker-record">
                <div><dt>{l('Contractor or owner', 'ठेकेदार या ज़िम्मेदार')}</dt><dd>{row.owner || '—'}</dd></div>
                <div><dt>{l('Planned finish', 'तय समाप्ति')}</dt><dd>{row.plannedFinish || '—'}</dd></div>
                <div><dt>{l('Actual finish', 'वास्तविक समाप्ति')}</dt><dd>{row.actualFinish || '—'}</dd></div>
                {row.scope && <div className="tracker-wide"><dt>{l('Work scope', 'काम का दायरा')}</dt><dd>{row.scope}</dd></div>}
                {row.notes && <div className="tracker-wide"><dt>{l('Site notes and blockers', 'साइट नोट्स और रुकावटें')}</dt><dd>{row.notes}</dd></div>}
              </dl>}
              <div className="tracker-expenses">
                <h3>{l('Expense log', 'खर्च का रिकॉर्ड')}</h3>
                {!row.expenses.length && <p className="tracker-context">{l('No expenses logged for this stage.', 'इस चरण के लिए कोई खर्च दर्ज नहीं है।')}</p>}
                {row.expenses.map((expense) => {
                  const editExpense = (patch: Partial<Expense>) => update(row.key, { expenses: row.expenses.map((item) => item.id === expense.id ? { ...item, ...patch } : item) });
                  return editing ? <fieldset key={expense.id} className="tracker-expense tracker-fields" disabled={saving} aria-label={l('Expense entry', 'खर्च की प्रविष्टि')}>
                    <label>{l('Date', 'तारीख')}<input type="date" value={expense.date} onChange={(event) => editExpense({ date: event.target.value })} /></label>
                    <label>{l('Category', 'श्रेणी')}<select value={expense.category} onChange={(event) => editExpense({ category: event.target.value as Expense['category'] })}>{expenseCategories.map((value) => <option value={value} key={value}>{categories[value]}</option>)}</select></label>
                    <label>{l('Amount (₹)', 'राशि (₹)')}<input type="number" min="0" max={maxStageAmount} step="0.01" value={expense.amount ?? ''} onChange={(event) => editExpense({ amount: stageAmount(event.target.valueAsNumber) })} /></label>
                    <label>{l('Invoice or note', 'बिल या नोट')}<input maxLength={200} value={expense.note} onChange={(event) => editExpense({ note: event.target.value })} /></label>
                    <button type="button" className="estimate-inline-action tracker-wide" onClick={() => update(row.key, { expenses: row.expenses.filter((item) => item.id !== expense.id) })}><X size={15} aria-hidden="true" />{l('Remove expense', 'खर्च हटाएँ')}</button>
                  </fieldset> : <p key={expense.id} className="tracker-expense tracker-expense-summary"><span>{categories[expense.category]}{expense.date && ` · ${expense.date}`}{expense.note && ` · ${expense.note}`}</span><strong>{displayMoney(expense.amount)}</strong></p>;
                })}
                {editing && <button type="button" className="estimate-inline-action" disabled={saving || row.expenses.length >= maxStageExpenses} onClick={() => update(row.key, { expenses: [...row.expenses, { id: crypto.randomUUID(), date: '', category: 'materials', amount: null, note: '' }] })}><Plus size={16} aria-hidden="true" />{l('Add expense', 'खर्च जोड़ें')}</button>}
              </div>
            </div>
          </details>
        ))}
      </div>
      {editing && <a className="estimate-inline-action tracker-save-link" href="#project-edit-actions">{l('Go to Save changes', 'बदलाव सहेजने पर जाएँ')}<ArrowUp size={15} aria-hidden="true" /></a>}
    </section>
  );
}
