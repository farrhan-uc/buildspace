import type { EstimateResult, ProjectInput } from '../engine';

export function reportRows(estimate: EstimateResult, project: ProjectInput) {
  return estimate.stages.map((stage) => ({
    stage: stage.name,
    subtotal: Math.round(stage.subtotal),
    percent: stage.percentOfProject,
    range_min: Math.round(stage.range.min),
    range_expected: Math.round(stage.range.expected),
    range_max: Math.round(stage.range.max),
    built_up_area_sq_ft: project.builtUpAreaSqFt,
    target_inr_per_sq_ft: project.targetRatePerSqFt ?? '',
    before_modifiers_inr: estimate.totalBeforeModifiers,
    project_total_inr: estimate.projectTotal,
  }));
}

export function encodeCsv(rows: Record<string, string | number>[]) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = rows.map((row) => headers.map((key) =>
    '"' + String(row[key]).replace(/"/g, '""') + '"').join(','));
  return [headers.join(','), ...lines].join('\r\n');
}
