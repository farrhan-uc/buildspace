import { constructionStages } from '../components/landing/content';
import type { StageResult } from '../engine';

export const progressStatuses = ['planned', 'in_progress', 'blocked', 'completed'] as const;
export const expenseCategories = ['materials', 'labour', 'equipment', 'other'] as const;
export const costCategories = ['materials', 'labour', 'other'] as const;
type CostCategory = typeof costCategories[number];
type CategoryTotals = Record<CostCategory, number>;
const paise = (amount: number) => Math.round(amount * 100);
const expenseLabels = {
  materials: ['Material', 'सामग्री'],
  labour: ['Labour', 'मज़दूरी'],
  equipment: ['Equipment', 'उपकरण'],
  other: ['Other', 'अन्य'],
} as const;
export const expenseCategoryLabel = (category: Expense['category'], locale: 'en' | 'hi') => expenseLabels[category][locale === 'hi' ? 1 : 0];
export const maxStageExpenses = 40;
export const maxStageAmount = 1_000_000_000;

const statusLabels = {
  planned: ['Planned', 'योजना बनी है'], in_progress: ['In progress', 'काम जारी है'],
  blocked: ['Blocked', 'काम रुका है'], completed: ['Completed', 'पूरा हुआ'],
} as const;
export const progressStatusLabel = (status: typeof progressStatuses[number], locale: 'en' | 'hi') => statusLabels[status][locale === 'hi' ? 1 : 0];

export type Expense = { id: string; date: string; category: typeof expenseCategories[number]; amount: number | null; note: string };
export type StageProgress = {
  key: string;
  title: string;
  scope: string;
  status: typeof progressStatuses[number];
  owner: string;
  plannedFinish: string;
  actualFinish: string;
  plannedCost: number | null;
  plannedCategories?: CategoryTotals;
  actualCost?: number | null;
  notes: string;
  expenses: Expense[];
};

const knownStages = new Set<string>(constructionStages.map((stage) => stage.key));
export const isTrackerStage = (key: string) => knownStages.has(key);
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
export const stageAmount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maxStageAmount
  ? Math.round(value * 100) / 100 : null;

export function trackerDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return '';
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value ? value : '';
}

export function readStageProgress(value: unknown): StageProgress[] {
  if (!Array.isArray(value)) return [];
  const used = new Set<string>();
  return value.slice(0, knownStages.size).flatMap((entry) => {
    const row = record(entry);
    if (typeof row.key !== 'string' || !knownStages.has(row.key) || used.has(row.key)) return [];
    used.add(row.key);
    const plannedCost = stageAmount(row.plannedCost);
    const categories = record(row.plannedCategories);
    const materials = stageAmount(categories.materials);
    const labour = stageAmount(categories.labour);
    const other = stageAmount(categories.other);
    const hasCategoryBaseline = plannedCost !== null && materials !== null && labour !== null && other !== null
      && paise(materials) + paise(labour) + paise(other) === paise(plannedCost);
    const expenseIds = new Set<string>();
    const expenses = Array.isArray(row.expenses) ? row.expenses.slice(0, maxStageExpenses).flatMap((entry): Expense[] => {
      const expense = record(entry);
      if (typeof expense.id !== 'string' || !/^[a-zA-Z0-9-]{1,40}$/.test(expense.id) || expenseIds.has(expense.id)) return [];
      expenseIds.add(expense.id);
      return [{ id: expense.id, date: trackerDate(expense.date), category: expenseCategories.find((key) => key === expense.category) ?? 'other', amount: stageAmount(expense.amount), note: text(expense.note, 200) }];
    }) : [];
    return [{
      key: row.key, title: text(row.title, 100), scope: text(row.scope, 400),
      status: progressStatuses.find((key) => key === row.status) ?? 'planned', owner: text(row.owner, 100),
      plannedFinish: trackerDate(row.plannedFinish), actualFinish: trackerDate(row.actualFinish), plannedCost,
      ...(hasCategoryBaseline && { plannedCategories: { materials, labour, other } }),
      ...(row.actualCost !== undefined && { actualCost: stageAmount(row.actualCost) }),
      notes: text(row.notes, 1200), expenses,
    }];
  });
}

function estimatedCategories(stage: StageResult, planned: number): CategoryTotals {
  const materialCost = stage.items.reduce((sum, item) => sum + item.materialCost, 0);
  const labourCost = stage.items.reduce((sum, item) => sum + item.labourCost, 0);
  const total = materialCost + labourCost;
  if (!total) return { materials: 0, labour: 0, other: planned };
  // Allocate the saved stage estimate using the line items' material/labour mix.
  const materials = Math.round(paise(planned) * (materialCost / total));
  return { materials: materials / 100, labour: (paise(planned) - materials) / 100, other: 0 };
}

function recordedExpenses(expenses: Expense[]) {
  const amounts: CategoryTotals = { materials: 0, labour: 0, other: 0 };
  let totalPaise: number | null = null;
  for (const expense of expenses) {
    if (expense.amount === null) continue;
    const value = paise(expense.amount);
    amounts[expense.category === 'equipment' ? 'other' : expense.category] += value;
    totalPaise = (totalPaise ?? 0) + value;
  }
  return {
    categories: { materials: amounts.materials / 100, labour: amounts.labour / 100, other: amounts.other / 100 },
    total: totalPaise === null ? null : totalPaise / 100,
  };
}

export function getStageProgressRows(stages: StageResult[], progress: StageProgress[] = []) {
  const records = new Map(progress.map((entry) => [entry.key, entry]));
  const estimates = new Map(stages.map((stage) => [stage.stageKey, stage]));
  return [...new Set([...records.keys(), ...estimates.keys()])].flatMap((key) => {
    const stage = estimates.get(key);
    if (!stage) return [];
    const row: StageProgress = records.get(key) ?? {
      key, title: '', scope: '', status: 'planned', owner: '', plannedFinish: '', actualFinish: '', plannedCost: null, notes: '', expenses: [],
    };
    const planned = row.plannedCost ?? Math.round(stage.subtotal * 100) / 100;
    const expenses = recordedExpenses(row.expenses);
    const actual = row.actualCost ?? expenses.total;
    const variance = actual === null ? null : (paise(actual) - paise(planned)) / 100;
    const plannedCategories = row.plannedCategories ?? estimatedCategories(stage, planned);
    return [{ row, stage, planned, actual, variance, plannedCategories, expenseCategories: expenses.categories }];
  });
}

export function summarizeStageCategories(rows: ReturnType<typeof getStageProgressRows>) {
  return costCategories.map((category) => ({
    category,
    planned: rows.reduce((sum, row) => sum + paise(row.plannedCategories[category]), 0) / 100,
    actual: rows.reduce((sum, row) => sum + paise(row.expenseCategories[category]), 0) / 100,
  }));
}
