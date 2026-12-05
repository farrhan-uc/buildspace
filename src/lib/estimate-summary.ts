import type { EstimateResult } from '@/engine';

export function getEstimateCostBreakdown(estimate: EstimateResult) {
  const items = estimate.stages.flatMap(({ items }) => items);
  const materialPaise = Math.round(items.reduce((sum, item) => sum + item.materialCost, 0) * 100);
  const labourPaise = Math.round(items.reduce((sum, item) => sum + item.labourCost, 0) * 100);
  const direct = (materialPaise + labourPaise) / 100;
  return { material: materialPaise / 100, labour: labourPaise / 100, direct, allowances: estimate.projectTotal - direct };
}
