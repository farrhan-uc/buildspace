import { describe, expect, it } from 'vitest';
import { buildEstimate } from '../engine';
import { getStageProgressRows, readStageProgress, summarizeStageCategories } from './project-progress';
import { readProjectDraft, readSavedProject, writeSavedInputs } from './saved-project';

describe('saved project tracking', () => {
  it('keeps user stage order and a fixed planned cost while comparing recorded expenses', () => {
    const progress = readStageProgress([{ key: 'masonry', plannedCost: 500, title: 'Boundary works', status: 'completed', expenses: [
      { id: 'payment-1', amount: 525.45, date: '2026-12-05', category: 'labour' },
      { id: 'payment-2', amount: 0, date: '2026-12-05', category: 'other' },
    ] }]);
    const rows = getStageProgressRows(buildEstimate({ targetRatePerSqFt: 2100 }).stages, progress);
    expect(rows).toHaveLength(13);
    expect(rows[0]).toMatchObject({ row: { key: 'masonry', title: 'Boundary works' }, planned: 500, actual: 525.45, variance: 25.45 });
    expect(rows[1]).toMatchObject({ actual: null, variance: null });
  });

  it('validates stage records and preserves them when legacy clients save estimates', () => {
    const progress = readStageProgress([
      { key: 'site-preparation', plannedFinish: '2026-02-30', expenses: [{ id: 'bill-1', amount: -25 }, { id: 'bill-1', amount: 100 }] },
      { key: 'bogus' }, { key: 'site-preparation', title: 'Duplicate' },
    ]);
    expect(progress).toHaveLength(1);
    expect(progress[0]).toMatchObject({ plannedFinish: '', expenses: [{ amount: null }] });
    expect(progress[0].expenses).toHaveLength(1);
    const inputs = writeSavedInputs(readProjectDraft({}, {}, {}), 1500000, { stageProgress: progress });
    const saved = readSavedProject({ id: 'project', name: 'House', inputs, updated_at: null });
    expect(saved.draft.progress).toEqual(progress);
  });

  it('uses a manually entered actual total, including zero, before the expense sum', () => {
    const stages = buildEstimate().stages;
    const progress = readStageProgress([{ key: stages[0].stageKey, plannedCost: 200, actualCost: 0, expenses: [{ id: 'bill-1', amount: 300 }] }]);
    expect(getStageProgressRows(stages, progress)[0]).toMatchObject({ planned: 200, actual: 0, variance: -200 });
    progress[0].actualCost = null;
    expect(getStageProgressRows(stages, progress)[0]).toMatchObject({ planned: 200, actual: 300, variance: 100 });
  });

  it('keeps category totals in paise and separates manual actuals from expense entries', () => {
    const stages = buildEstimate().stages.slice(0, 2);
    const progress = readStageProgress([
      { key: stages[0].stageKey, plannedCost: 100.01, actualCost: 500, expenses: [
        { id: 'one', category: 'materials', amount: 0.1 }, { id: 'two', category: 'materials', amount: 0.2 },
        { id: 'three', category: 'labour', amount: 5 }, { id: 'four', category: 'equipment', amount: 3 },
        { id: 'five', category: 'other', amount: 2.45 }, { id: 'six', category: 'labour', amount: null },
      ] },
      { key: stages[1].stageKey, plannedCost: 15, plannedCategories: { materials: 10, labour: 5, other: 0 },
        expenses: [{ id: 'seven', category: 'materials', amount: 1.02 }] },
    ]);
    const rows = getStageProgressRows(stages, progress);
    expect(rows[0]).toMatchObject({ actual: 500, expenseCategories: { materials: 0.3, labour: 5, other: 5.45 } });
    expect(Object.values(rows[0].plannedCategories).reduce((a, b) => a + b)).toBeCloseTo(100.01);
    expect(rows[1].plannedCategories).toEqual({ materials: 10, labour: 5, other: 0 });
    expect(summarizeStageCategories(rows).map(({ actual }) => actual)).toEqual([1.32, 5, 5.45]);
  });
});
