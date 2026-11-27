import { defaultModifiers, defaultProject, type ProjectInput, type ProjectSettings } from '../engine';

type SavedInputs = Partial<ProjectInput> & {
  area?: number;
  estimateDetails?: { modifiers?: Partial<ProjectSettings>; overrides?: Record<string, number>; total?: number };
};
export type SavedRow = {
  id: string; name: string; inputs: SavedInputs | null; updated_at: string;
  total_cost?: number | null; modifiers?: Partial<ProjectSettings>;
};

export function restoreEstimate(row: SavedRow) {
  const { estimateDetails, area, ...inputs } = row.inputs ?? {};
  const project = { ...defaultProject, ...inputs, projectName: row.name,
    builtUpAreaSqFt: inputs.builtUpAreaSqFt ?? area ?? defaultProject.builtUpAreaSqFt,
    region: 'Kota' };
  const modifiers = { ...defaultModifiers, ...row.modifiers, ...estimateDetails?.modifiers };
  const overrides = estimateDetails?.overrides ?? {};
  return { project, modifiers, overrides };
}

export function projectPayload(id: string, userId: string, project: ProjectInput, modifiers: ProjectSettings, overrides: Record<string, number>, total: number) {
  return { id, user_id: userId, name: project.projectName.trim().slice(0, 120),
    inputs: { ...project, estimateDetails: { modifiers, overrides, total } },
    updated_at: new Date().toISOString() };
}

export function savedTotal(row: SavedRow) {
  return row.inputs?.estimateDetails?.total ?? row.total_cost ?? null;
}
