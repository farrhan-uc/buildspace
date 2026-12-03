import { describe, expect, it } from 'vitest';
import { buildEstimate, defaultProject, getBillOfMaterials } from './index';
import { defaultTargetRatePerSqFt } from './rates';

describe('BuildSpace estimation engine', () => {
  it('keeps the 1,000 sq ft Kota reference within a practical item-rate range', () => {
    const estimate = buildEstimate({
      ...defaultProject,
      projectName: 'Reference 1k House',
      builtUpAreaSqFt: 1000,
      plotAreaSqFt: 1200,
      floors: 1,
      region: 'Kota',
    });

    expect(estimate.projectTotal).toBeGreaterThan(1_600_000);
    expect(estimate.projectTotal).toBeLessThan(2_000_000);
    expect(estimate.stages).toHaveLength(13);
    const excavation = estimate.stages[0].items.find((item) => item.itemId === 'site-earthwork');
    expect(excavation?.labourRate).toBeLessThan(15);
    const rebar = estimate.stages[1].items.find((item) => item.itemId === 'footing-steel');
    expect(rebar?.materialRate).toBe(63);
    expect(rebar?.labourRate).toBe(13);
  });

  it('shows the item-rate comparison while respecting a budget and rate overrides', () => {
    const inputs = { ...defaultProject, targetRatePerSqFt: defaultTargetRatePerSqFt };
    const budget = buildEstimate(inputs);
    const itemRates = buildEstimate({ ...inputs, targetRatePerSqFt: undefined });
    const override = buildEstimate(inputs, { steel_tmt: 75 });

    expect(budget.projectTotal).toBe(1_500_000);
    expect(budget.itemRatePerSqFt).toBe(itemRates.perSqFt);
    expect(override.itemRatePerSqFt).toBeGreaterThan(budget.itemRatePerSqFt);
    expect(override.projectTotal).toBe(budget.projectTotal);
  });

  it('keeps every line item internally consistent', () => {
    const estimate = buildEstimate({
      ...defaultProject,
      builtUpAreaSqFt: 1200,
      region: 'Kota',
    });

    for (const stage of estimate.stages) {
      for (const item of stage.items) {
        expect(item.materialCost + item.labourCost).toBe(item.total);
        expect(item.quantity).toBeGreaterThan(0);
        expect(item.materialRate).toBeGreaterThanOrEqual(0);
        expect(item.labourRate).toBeGreaterThanOrEqual(0);
      }
      expect(stage.subtotal).toBeGreaterThan(0);
    }
  });

  it('produces a realistic BOM for ordering', () => {
    const project = {
      ...defaultProject,
      builtUpAreaSqFt: 1000,
      plotAreaSqFt: 1200,
      region: 'Kota',
    };
    const bom = getBillOfMaterials(project);

    expect(bom.cementBags).toBeGreaterThan(200);
    expect(bom.steelKg).toBeGreaterThan(2000);
    expect(bom.sandCft).toBeGreaterThan(2000);
    expect(bom.aggregateCft).toBeGreaterThan(1500);
    expect(bom.bricksNos).toBeGreaterThan(4000);
  });
});
