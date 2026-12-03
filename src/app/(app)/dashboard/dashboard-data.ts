import { readSavedEstimateTotal } from '@/lib/saved-project';

export type SavedProjectRow = {
  id: string;
  name: string;
  inputs: { area?: unknown; builtUpAreaSqFt?: unknown; city?: unknown; region?: unknown } | null;
  total_cost?: unknown;
  updated_at: string | null;
};

export type DashboardProject = ReturnType<typeof readSavedProject>;

function readNumber(value: unknown) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function readText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export function readSavedProject(row: SavedProjectRow) {
  const { inputs } = row;
  const area = readNumber(inputs?.builtUpAreaSqFt) ?? readNumber(inputs?.area);
  const updatedAt = row.updated_at && Number.isFinite(Date.parse(row.updated_at)) ? row.updated_at : null;
  return {
    id: row.id,
    name: row.name,
    area: area && area > 0 ? area : null,
    location: readText(inputs?.city) || readText(inputs?.region),
    estimate: readSavedEstimateTotal(row.inputs, row.total_cost),
    updatedAt,
  };
}

export function summarizeProjects(projects: DashboardProject[]) {
  let estimateCount = 0;
  let estimateTotal = 0;
  for (const { estimate } of projects) {
    if (estimate !== null) {
      estimateCount += 1;
      estimateTotal += estimate;
    }
  }
  return { projectCount: projects.length, estimateCount, estimateTotal, latest: projects[0] };
}
