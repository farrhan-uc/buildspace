import { describe, it, expect, vi } from 'vitest';
import { buildEstimate, defaultProject, defaultModifiers } from '../engine';
import { callbackPath, sendError } from './recovery';
import { projectPayload, restoreEstimate, savedTotal } from './saved-estimate';
import { reportRows, encodeCsv } from './report-csv';
import { stageGuide } from './stage-guide';
import { getSupplierResults } from './suppliers';

describe('Recovery callback', () => {
  it('sends a successful recovery to the password form', async () => {
    const exchange = vi.fn(async () => ({ error: null }));
    expect(await callbackPath(new URLSearchParams({ code: 'fixture', next: '/reset-password' }), exchange)).toBe('/reset-password');
    expect(exchange).toHaveBeenCalledTimes(1);
  });
  it('uses the dashboard for ordinary successful sign-in', async () => {
    expect(await callbackPath(new URLSearchParams({ code: 'fixture' }), async () => ({ error: null }))).toBe('/dashboard');
  });
  it('returns an actionable recovery page for missing and expired links', async () => {
    const exchange = vi.fn(async () => ({ error: 'expired' }));
    const params = new URLSearchParams({ next: '/reset-password' });
    expect(await callbackPath(params, exchange)).toBe('/forgot-password?link=invalid');
    expect(exchange).toHaveBeenCalledTimes(0);
    params.set('code', 'fixture');
    expect(await callbackPath(params, exchange)).toBe('/forgot-password?link=invalid');
    expect(await callbackPath(params, async () => { throw new Error('offline'); })).toBe('/forgot-password?link=invalid');
    expect(sendError(429)).toContain('sending limit');
  });
});

describe('Estimate, save, reopen and export', () => {
  it('reconciles 13 scaled stages and keeps quantities and BOM at the calculated values', () => {
    const base = buildEstimate();
    const project = { ...defaultProject, targetRatePerSqFt: 2200.25 };
    const estimate = buildEstimate(project);
    expect(estimate.projectTotal).toBe(2200250);
    expect(estimate.stages).toHaveLength(13);
    expect(estimate.bom).toEqual(base.bom);
    const subtotal = estimate.stages.reduce((sum, stage) => sum + stage.subtotal, 0);
    expect(Math.round(subtotal * 1.2)).toBe(estimate.projectTotal);
    estimate.stages.forEach((stage, index) => {
      expect(stageGuide[stage.stageKey]).toHaveLength(2);
      expect(stage.items.reduce((sum, item) => sum + item.total, 0)).toBeCloseTo(stage.subtotal, 5);
      expect(stage.percentOfProject).toBe(base.stages[index].percentOfProject);
      expect(stage.range.min).toBeLessThan(stage.range.expected);
      expect(stage.range.max).toBeGreaterThan(stage.range.expected);
      stage.items.forEach((item, itemIndex) => {
        expect(item.quantity).toBe(base.stages[index].items[itemIndex].quantity);
        expect(item.materialCost + item.labourCost).toBeCloseTo(item.total, 5);
      });
    });
  });
  it('round trips a saved target, modifiers and overrides into all 13 CSV rows', () => {
    const project = { ...defaultProject, targetRatePerSqFt: 1800.75 };
    const modifiers = { ...defaultModifiers, gstPercent: 7 };
    const overrides = { steel_tmt: 90 };
    const estimate = buildEstimate(project, overrides, modifiers);
    const row = projectPayload('estimate-id', 'owner-id', project, modifiers, overrides, estimate.projectTotal);
    const snapshot = restoreEstimate(row);
    expect(snapshot).toEqual({ project, modifiers, overrides });
    const reopened = buildEstimate(snapshot.project, snapshot.overrides, snapshot.modifiers);
    expect(savedTotal(row)).toBe(reopened.projectTotal);
    const rows = reportRows(reopened, snapshot.project);
    expect(rows).toHaveLength(13);
    expect(rows[12].target_inr_per_sq_ft).toBe(1800.75);
    expect(rows[0].project_total_inr).toBe(1800750);
    expect(encodeCsv(rows).split('\r\n')).toHaveLength(14);
    expect(encodeCsv([{ stage: 'Doors, "wood"' }])).toContain('"Doors, ""wood"""');
  });
  it('reopens a legacy estimate without assigning a target', () => {
    const row = { id: 'old', name: 'Earlier estimate', inputs: { area: 800 }, updated_at: '', total_cost: 123 };
    expect(restoreEstimate(row).project.targetRatePerSqFt).toBeUndefined();
    expect(restoreEstimate(row).project.builtUpAreaSqFt).toBe(800);
    expect(savedTotal(row)).toBe(123);
  });
  it('filters the Kota sample directory', () => {
    expect(getSupplierResults('steel')).toHaveLength(1);
    expect(getSupplierResults('all')).toHaveLength(7);
    expect(getSupplierResults('unlisted')).toHaveLength(0);
  });
});
