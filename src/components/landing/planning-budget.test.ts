import { describe, expect, it } from 'vitest';
import { constructionStages } from './content';
import { exampleRate, getPlanningBudget } from './planning-budget';

describe('the public stage guide budget', () => {
  it('pairs all 13 engine stages with distinct illustrations and practical details', () => {
    const { stagesByKey } = getPlanningBudget('1000', '');

    expect(constructionStages).toHaveLength(13);
    expect(new Set(constructionStages.map((stage) => stage.key))).toEqual(new Set(stagesByKey.keys()));
    expect(new Set(constructionStages.map((stage) => stage.image)).size).toBe(13);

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
  });

  it('updates all stage allowances and reconciles the quote total', () => {
    const firstQuote = getPlanningBudget('1500', '1800');
    const secondQuote = getPlanningBudget('1500', '2000');
    const stageSubtotal = [...firstQuote.stagesByKey.values()].reduce((sum, stage) => sum + stage.subtotal, 0);
    const phaseSubtotal = firstQuote.phaseTotals.reduce((sum, phase) => sum + phase.value, 0);

    expect(firstQuote.isExample).toBe(false);
    expect(firstQuote.estimate?.projectTotal).toBe(2_700_000);
    expect(phaseSubtotal).toBeCloseTo(stageSubtotal, 4);
    expect(Math.round(stageSubtotal)).toBe(firstQuote.estimate?.totalBeforeModifiers);
    for (const [key, stage] of firstQuote.stagesByKey) {
      expect(secondQuote.stagesByKey.get(key)?.subtotal).toBeGreaterThan(stage.subtotal);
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
