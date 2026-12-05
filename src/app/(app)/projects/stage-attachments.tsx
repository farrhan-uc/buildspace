'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Plus, Save, Trash2, Upload } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { trackerFileLimit, trackerImageTypes, trackerReceiptTypes, type TrackerFile } from '@/lib/tracker-files';
import { costCategories, expenseCategoryLabel, maxStageAmount, maxStageExpenses, stageAmount, type Expense, type StageProgress } from '@/lib/project-progress';

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

type Props = {
  projectId: string;
  row: StageProgress;
  savedExpenses: Expense[];
  previousActual?: number | null;
  editing: boolean;
  saving: boolean;
  canSave: boolean;
  saveFeedback?: { text: string; success: boolean };
  onSave: () => void;
  onExpenses: (expenses: Expense[]) => void;
};

export function StageAttachments({ projectId, row, savedExpenses, previousActual, editing, saving, canSave, saveFeedback, onSave, onExpenses }: Props) {
  const { l, locale } = useLanguage();
  const [files, setFiles] = useState<TrackerFile[]>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [photoDate, setPhotoDate] = useState(today);
  const [reload, setReload] = useState(0);
  const photoInput = useRef<HTMLInputElement>(null);
  const endpoint = `/api/projects/${projectId}/stages/${row.key}/files`;
  const linkedExpenses = savedExpenses.map(({ id }) => id).join(',');

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal }).then(async (response) => {
      const result = await response.json();
      if (response.ok) setFiles(result.files);
      else setError(result.error ?? 'failed');
    }).catch(() => { if (!controller.signal.aborted) setError('failed'); });
    return () => controller.abort();
  }, [endpoint, linkedExpenses, reload]);

  function url(file: TrackerFile, preview = false) {
    return `${endpoint}?${new URLSearchParams({ key: file.key, ...(preview && { preview: '1' }) })}`;
  }

  async function upload(file: File, date: string, expenseId?: string) {
    setError(undefined);
    if (file.size > trackerFileLimit) { setError('size'); return; }
    if (!date) { setError('invalid'); return; }
    const body = new FormData();
    body.set('file', file);
    body.set('date', date);
    if (expenseId) body.set('expenseId', expenseId);
    setBusy(true);
    try {
      const response = await fetch(endpoint, { method: 'POST', body });
      const result = await response.json();
      if (!response.ok) setError(result.error ?? 'failed');
      else {
        setFiles((current) => [...(current ?? []), result.file].sort((a, b) => b.date.localeCompare(a.date)));
        setReload((value) => value + 1);
        if (!expenseId && photoInput.current) photoInput.current.value = '';
      }
    } catch { setError('failed'); }
    finally { setBusy(false); }
  }

  async function remove(file: TrackerFile) {
    if (!window.confirm(l(`Remove ${file.name}?`, `${file.name} हटाएँ?`))) return;
    setError(undefined);
    setBusy(true);
    try {
      const response = await fetch(url(file), { method: 'DELETE' });
      if (!response.ok) setError('failed');
      else {
        setFiles((current) => current?.filter(({ key }) => key !== file.key));
        setReload((value) => value + 1);
      }
    } catch { setError('failed'); }
    finally { setBusy(false); }
  }

  function fileActions(file: TrackerFile) {
    return <div className="tracker-file-actions">
      <a className="estimate-inline-action" href={url(file)} aria-label={l(`Download ${file.name}`, `${file.name} डाउनलोड करें`)}><Download size={15} aria-hidden="true" />{l('Download', 'डाउनलोड')}</a>
      {editing && <button type="button" className="estimate-inline-action" disabled={busy || saving} onClick={() => void remove(file)} aria-label={l(`Remove ${file.name}`, `${file.name} हटाएँ`)}><Trash2 size={15} aria-hidden="true" />{l('Remove', 'हटाएँ')}</button>}
    </div>;
  }

  const photosByDate = new Map<string, TrackerFile[]>();
  for (const file of files ?? []) if (!file.expenseId) photosByDate.set(file.date, [...(photosByDate.get(file.date) ?? []), file]);
  const messages: Record<string, string> = {
    size: l('Choose a file up to 3 MB.', '3 MB तक की फ़ाइल चुनें।'),
    invalid: l('Select a valid date and a supported file.', 'सही तारीख और समर्थित फ़ाइल चुनें।'),
    unsaved: l('Save the expense before uploading its receipt.', 'रसीद अपलोड करने से पहले खर्च सहेजें।'),
    full: l('This stage has reached its file limit.', 'इस चरण की फ़ाइल सीमा पूरी हो गई है।'),
    setup: l('File storage is currently unavailable.', 'फ़ाइल स्टोरेज अभी उपलब्ध नहीं है।'),
    auth: l('Sign in to access project files.', 'प्रोजेक्ट फ़ाइलों के लिए साइन इन करें।'),
  };

  return <div className="tracker-attachments">
    {error && <p className="tracker-context" role="alert">{messages[error] ?? l('The file action did not complete. Try again.', 'फ़ाइल का काम पूरा नहीं हुआ। फिर कोशिश करें।')}{!files && <button type="button" className="estimate-inline-action" onClick={() => { setError(undefined); setReload((value) => value + 1); }}>{l('Retry', 'फिर कोशिश करें')}</button>}</p>}
    <div className="tracker-expenses">
      <h3>{l('Actual expenses', 'वास्तविक खर्च')}</h3>
      {editing && previousActual != null && <p className="tracker-context">
        {l(`When you change these expenses and save, their total replaces the manually entered actual cost of ${money.format(previousActual)}.`,
          `इन खर्चों को बदलकर सहेजने पर उनका कुल हाथ से दर्ज की गई ${money.format(previousActual)} की वास्तविक लागत की जगह लेगा।`)}
      </p>}
      {!row.expenses.length && <p className="tracker-context">{l('No expenses logged.', 'कोई खर्च दर्ज नहीं है।')}</p>}
      {row.expenses.map((expense) => {
        const saved = savedExpenses.some(({ id }) => id === expense.id);
        const category = expense.category === 'equipment' ? 'other' : expense.category;
        const editExpense = (patch: Partial<Expense>) => onExpenses(row.expenses.map((item) => item.id === expense.id ? { ...item, ...patch } : item));
        const receipts = files?.filter(({ expenseId }) => expenseId === expense.id) ?? [];
        return <div key={expense.id} className="tracker-expense">
          {editing ? <fieldset className="tracker-fields" disabled={saving} aria-label={l('Expense entry', 'खर्च की प्रविष्टि')}>
            <label>{l('Amount (₹)', 'राशि (₹)')}<input id={`expense-amount-${expense.id}`} type="number" min="0" max={maxStageAmount} step="0.01" value={expense.amount ?? ''} onChange={(event) => editExpense({ amount: stageAmount(event.target.valueAsNumber) })} /></label>
            <label>{l('Expense type', 'खर्च का प्रकार')}<select value={category} onChange={(event) => {
              const selected = costCategories.find((value) => value === event.target.value);
              if (selected) editExpense({ category: selected });
            }}>
              {costCategories.map((option) => (
                <option key={option} value={option}>{expenseCategoryLabel(option, locale)}</option>
              ))}
            </select></label>
            <label>{l('Remark (optional)', 'टिप्पणी (वैकल्पिक)')}<input value={expense.note} maxLength={200} onChange={(event) => editExpense({ note: event.target.value })} /></label>
            <label>{l('Date', 'तारीख')}<input type="date" value={expense.date} onChange={(event) => editExpense({ date: event.target.value })} /></label>
            {saved ? <label className="tracker-expense-receipt-input">{l('Upload bill or receipt', 'बिल या रसीद अपलोड करें')}<input type="file" accept={trackerReceiptTypes.join(',')} disabled={busy || !files} onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file, expense.date || today(), expense.id);
              event.target.value = '';
            }} /></label> : <p className="tracker-expense-receipt-input tracker-context">{l('Save changes before attaching a receipt.', 'रसीद जोड़ने से पहले बदलाव सहेजें।')}</p>}
            {(!saved || (files && !receipts.length)) && <button type="button" className="estimate-inline-action tracker-wide" onClick={() => onExpenses(row.expenses.filter(({ id }) => id !== expense.id))}>{l('Remove expense', 'खर्च हटाएँ')}</button>}
          </fieldset> : <p className="tracker-expense-summary"><span>{[expense.date, expenseCategoryLabel(category, locale), expense.note].filter(Boolean).join(' · ')}</span><strong>{expense.amount === null ? '—' : money.format(expense.amount)}</strong></p>}
          {receipts.map((file) => <div className="tracker-receipt" key={file.key}><span>{file.name}</span>{fileActions(file)}</div>)}
        </div>;
      })}
      {editing && <button type="button" className="estimate-inline-action tracker-add-expense" disabled={saving || row.expenses.length >= maxStageExpenses} onClick={() => {
        const id = crypto.randomUUID();
        onExpenses([...row.expenses, { id, date: today(), category: 'other', amount: null, note: '' }]);
        requestAnimationFrame(() => document.getElementById(`expense-amount-${id}`)?.focus());
      }}>
        <Plus size={16} aria-hidden="true" />{row.expenses.length ? l('Add more expenses', 'और खर्च जोड़ें') : l('Add expense', 'खर्च जोड़ें')}
      </button>}
      {editing && <div className="tracker-expense-save">
        <button type="button" className="estimate-button estimate-button-primary" disabled={!canSave || saving || busy} onClick={onSave}>
          <Save size={16} aria-hidden="true" />{saving ? l('Saving…', 'सहेजा जा रहा है…') : l('Save changes', 'बदलाव सहेजें')}
        </button>
        {saveFeedback && <p className="tracker-context" role={saveFeedback.success ? 'status' : 'alert'}>{saveFeedback.text}</p>}
      </div>}
    </div>
    <div className="tracker-site-photos">
      <h3>{l('Site photos', 'साइट की तस्वीरें')}</h3>
      {!files && !error && <p className="tracker-context" role="status">{l('Loading files…', 'फ़ाइलें लोड हो रही हैं…')}</p>}
      {files && !photosByDate.size && <p className="tracker-context">{l('No site photos yet.', 'अभी साइट की कोई तस्वीर नहीं है।')}</p>}
      {[...photosByDate].map(([date, photos]) => <div key={date} className="tracker-photo-group">
        <h4><time dateTime={date}>{date}</time></h4>
        <ul className="tracker-photos">{photos.map((file) => <li key={file.key}>
          {/* Private thumbnails are authorized by the same route as downloads. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url(file, true)} width={192} height={120} loading="lazy" alt={l(`Site photo on ${date}`, `${date} की साइट तस्वीर`)} />
          {fileActions(file)}
        </li>)}</ul>
      </div>)}
      {editing && <form className="tracker-file-form" onSubmit={(event) => {
        event.preventDefault();
        const file = photoInput.current?.files?.[0];
        if (file) void upload(file, photoDate);
      }}>
        <label>{l('Photo date', 'तस्वीर की तारीख')}<input type="date" required value={photoDate} onChange={(event) => setPhotoDate(event.target.value)} /></label>
        <label>{l('Site photo', 'साइट की तस्वीर')}<input type="file" required accept={trackerImageTypes.join(',')} ref={photoInput} /></label>
        <button type="submit" className="estimate-button" disabled={busy || saving || !files}><Upload size={15} aria-hidden="true" />{busy ? l('Working…', 'कार्य जारी है…') : l('Upload photo', 'तस्वीर अपलोड करें')}</button>
      </form>}
    </div>
  </div>;
}
