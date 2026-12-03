import { describe, expect, it } from 'vitest';
import { constructionPhases, constructionStages } from './content';
import { exampleRate, getPlanningBudget } from './planning-budget';
import { hindiPhases, hindiStages } from './stage-translations';

describe('the public stage guide budget', () => {
  it('pairs all 13 engine stages with distinct illustrations and practical details', () => {
    const { estimate, stagesByKey } = getPlanningBudget('1000', '');

    expect(constructionStages).toHaveLength(13);
    expect(new Set(constructionStages.map((stage) => stage.key))).toEqual(new Set(stagesByKey.keys()));
    expect(new Set(constructionStages.map((stage) => stage.key))).toEqual(new Set(estimate?.stages.map((stage) => stage.stageKey)));
    expect(new Set(constructionStages.map((stage) => stage.image)).size).toBe(13);
    expect(constructionStages.reduce((sum, stage) => sum + stage.budgetShare, 0)).toBe(100);

    for (const stage of constructionStages) {
      expect(stage.alt).not.toBe('');
      expect(stage.scope.length).toBeGreaterThan(0);
      expect(stage.materials.length).toBeGreaterThan(0);
      expect(stage.checks.length).toBeGreaterThan(0);
      expect(stage.costDrivers).not.toBe('');
    }
  });

  it('uses the illustrative rate when the quote is blank', () => {
    const budget = getPlanningBudget('1000', '');

    expect(budget.isExample).toBe(true);
    expect(budget.estimate?.projectTotal).toBe(1000 * exampleRate);
    expect(budget.stagesByKey.get('doors-windows')).toBe(87_500);
  });

  it('covers every phase and all stage detail fields in Hindi', () => {
    const devanagari = /[\u0900-\u097f]/;
    for (const phase of constructionPhases) {
      expect(hindiPhases[phase.key].name).toMatch(devanagari);
      expect(hindiPhases[phase.key].description).toMatch(devanagari);
    }
    for (const stage of constructionStages) {
      const { label, alt, description, scope, materials, checks, costDrivers } = hindiStages[stage.key];
      expect(scope).toHaveLength(stage.scope.length);
      expect(materials).toHaveLength(stage.materials.length);
      expect(checks).toHaveLength(stage.checks.length);
      for (const text of [label, alt, description, costDrivers, ...scope, ...materials, ...checks]) {
        expect(text).toMatch(devanagari);
      }
    }
  });

  it('updates all stage allowances and reconciles the quote total', () => {
    const firstQuote = getPlanningBudget('1500', '1800');
    const secondQuote = getPlanningBudget('1500', '2000');
    const stageSubtotal = [...firstQuote.stagesByKey.values()].reduce((sum, stage) => sum + stage, 0);
    const phaseSubtotal = firstQuote.phaseTotals.reduce((sum, phase) => sum + phase.value, 0);

    expect(firstQuote.isExample).toBe(false);
    expect(firstQuote.estimate?.projectTotal).toBe(2_700_000);
    expect(phaseSubtotal).toBe(stageSubtotal);
    expect(stageSubtotal).toBe(firstQuote.estimate?.totalBeforeModifiers);
    for (const [key, stage] of firstQuote.stagesByKey) {
      expect(secondQuote.stagesByKey.get(key)).toBeGreaterThan(stage);
    }
  });

  it.each([['', '1800'], ['100.5', '1800'], ['1000', '0'], ['1000', 'Infinity']])(
    'withholds the total and stage prices for invalid inputs (%s, %s)',
    (area, rate) => {
      const budget = getPlanningBudget(area, rate);

      expect(budget.estimate).toBeNull();
      expect(budget.stagesByKey.size).toBe(0);
    },
  );
});
