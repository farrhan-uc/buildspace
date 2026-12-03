import { buildEstimate } from '../../engine';
import { constructionPhases } from './content';

export const minimumArea = 200;
export const maximumArea = 20000;
export const exampleRate = 1500;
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
  const stagesByKey = new Map(estimate?.stages.map((stage) => [stage.stageKey, stage]));
  const phaseTotals = constructionPhases.map((phase) => ({
    key: phase.key,
    name: phase.name,
    value: phase.stages.reduce((sum, stage) => sum + (stagesByKey.get(stage.key)?.subtotal ?? 0), 0),
  }));

  return { area, rate, isExample, validArea, validRate, estimate, stagesByKey, phaseTotals };
}

export type PlanningBudget = ReturnType<typeof getPlanningBudget>;
