import { buildEstimate } from '../../engine';
import { defaultTargetRatePerSqFt } from '../../engine/rates';
import { constructionPhases, constructionStages } from './content';

export const minimumArea = 200;
export const maximumArea = 20000;
export const exampleRate = defaultTargetRatePerSqFt;
export const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const quantityFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const rateFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export function getPlanningBudget(areaInput: string, rateInput: string) {
  const area = Number(areaInput);
  const isExample = rateInput.trim() === '';
  const rate = isExample ? exampleRate : Number(rateInput);
  const validArea = Number.isInteger(area) && area >= minimumArea && area <= maximumArea;
  const validRate = rate >= 0.01 && Number.isSafeInteger(Math.round(rate * maximumArea));
  const estimate = validArea && validRate ? buildEstimate({ builtUpAreaSqFt: area, targetRatePerSqFt: rate }) : null;
  const stagesByKey = new Map<string, number>();
  if (estimate) {
    let cumulativeShare = 0;
    let allocated = 0;
    for (const stage of constructionStages) {
      cumulativeShare += stage.budgetShare;
      // Round the running allocation so every displayed stage adds up to the works subtotal.
      const nextAllocation = Math.round(estimate.totalBeforeModifiers * (cumulativeShare / 100));
      stagesByKey.set(stage.key, nextAllocation - allocated);
      allocated = nextAllocation;
    }
  }
  const phaseTotals = constructionPhases.map((phase) => ({
    key: phase.key,
    name: phase.name,
    value: phase.stages.reduce((sum, stage) => sum + (stagesByKey.get(stage.key) ?? 0), 0),
  }));

  return { area, rate, isExample, validArea, validRate, estimate, stagesByKey, phaseTotals };
}

export type PlanningBudget = ReturnType<typeof getPlanningBudget>;
