import { describe, expect, it } from 'vitest';
import { buildEstimate } from '../engine';
import { readProjectDraft, readSavedProject, writeSavedInputs } from './saved-project';

describe('saved estimates', () => {
  it('restores older records using the stored project name, area, tier and modifiers', () => {
    const project = readSavedProject({
      id: 'legacy',
      name: 'Roof extension',
      inputs: { projectName: 'Old title', area: '1200', city: 'Jaipur' },
      tier: 'premium',
      labour_model: 'labour_only',
      modifiers: { gstPercent: 9 },
      total_cost: '2100000',
      updated_at: null,
    });

    expect(project.savedTotal).toBe(2100000);
    expect(project.draft.project).toMatchObject({
      projectName: 'Roof extension', builtUpAreaSqFt: 1200, targetRatePerSqFt: 1500, region: 'Jaipur', qualityTier: 'Premium', labourModel: 'labour_only',
    });
    expect(project.draft.modifiers.gstPercent).toBe(9);
    const estimate = buildEstimate(project.draft.project, project.draft.overrides, project.draft.modifiers);
    expect(estimate.stages).toHaveLength(13);
    expect(estimate.perSqFt).toBe(1500);
    expect(estimate.projectTotal).toBe(1800000);
  });

  it('round-trips editable inputs, allowances and custom material rates in the same record shape', () => {
    const draft = readProjectDraft({ projectName: 'Courtyard', builtUpAreaSqFt: 1500, targetRatePerSqFt: 1860 },
      { gstPercent: 9, contingencyPercent: 7 }, { cement_opc: 575, sand_river: 0 });
    const estimate = buildEstimate(draft.project, draft.overrides, draft.modifiers);
    const inputs = writeSavedInputs(draft, estimate.projectTotal, { area: 1200, importedBy: 'legacy' });
    const reopened = readSavedProject({ id: 'same-project', name: 'Courtyard', inputs, updated_at: null });

    expect(inputs).toMatchObject({ area: 1500, importedBy: 'legacy' });
    expect(reopened.savedTotal).toBe(2790000);
    expect(reopened.draft).toEqual(draft);

    const noQuote = { ...draft, project: { ...draft.project, targetRatePerSqFt: undefined } };
    const afterEdit = JSON.parse(JSON.stringify(writeSavedInputs(noQuote, 0, inputs)));
    expect(afterEdit.targetRatePerSqFt).toBeNull();
    const recalculated = readSavedProject({ id: 'same-project', name: 'Courtyard', inputs: afterEdit, updated_at: null, total_cost: 1 });
    expect(recalculated.savedTotal).toBe(0);
    expect(recalculated.draft.project.targetRatePerSqFt).toBeUndefined();
  });
});
