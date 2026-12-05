import { defaultModifiers, defaultProject, type ProjectInput, type ProjectSettings } from '../engine';
import { defaultRates, defaultTargetRatePerSqFt } from '../engine/rates';
import { readStageProgress, type StageProgress } from './project-progress';

export type ProjectDraft = {
  project: ProjectInput;
  modifiers: ProjectSettings;
  overrides: Record<string, number>;
  progress?: StageProgress[];
};

export type SavedProject = {
  id: string;
  revision: string | null;
  savedTotal: number | null;
  draft: ProjectDraft;
};

type SavedProjectRow = {
  id: string;
  name: string;
  inputs: unknown;
  updated_at: string | null;
  tier?: unknown;
  labour_model?: unknown;
  modifiers?: unknown;
  total_cost?: unknown;
};

const buildingTypes = ['residential_house', 'duplex', 'villa', 'commercial_shop_cum_house'] as const;
const structureTypes = ['rcc', 'load_bearing'] as const;
const qualityTiers = ['Economy', 'Standard', 'Premium', 'Luxury'] as const;
const labourModels = ['labour_only', 'material_labour', 'owner_material'] as const;
const volatility = ['stable', 'moderate', 'high'] as const;

export function projectRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function projectNumber(value: unknown) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function nonNegative(value: unknown, fallback: number) {
  const number = projectNumber(value);
  return number !== null && number >= 0 ? number : fallback;
}

function readChoice<T extends string>(value: unknown, choices: readonly T[], fallback: T): T {
  return choices.find((choice) => typeof value === 'string' && choice.toLowerCase() === value.toLowerCase()) ?? fallback;
}

export function readProjectDraft(input: unknown, settings: unknown, rates: unknown, legacy?: SavedProjectRow): ProjectDraft {
  const raw = projectRecord(input);
  const modifiers = projectRecord(settings);
  const overrides = projectRecord(rates);
  const city = typeof raw.city === 'string' ? raw.city : defaultProject.city;
  const targetRate = projectNumber(raw.targetRatePerSqFt);
  const allowedRates = defaultRates.flatMap(({ materialKey }) => {
    const rate = projectNumber(overrides[materialKey]);
    return rate !== null && rate >= 0 ? [[materialKey, rate] as const] : [];
  });
  return {
    project: {
      projectName: legacy?.name ?? (typeof raw.projectName === 'string' ? raw.projectName : defaultProject.projectName),
      city,
      region: typeof raw.region === 'string' ? raw.region : city,
      buildingType: readChoice(raw.buildingType, buildingTypes, defaultProject.buildingType),
      structureType: readChoice(raw.structureType, structureTypes, defaultProject.structureType),
      qualityTier: readChoice(raw.qualityTier ?? legacy?.tier, qualityTiers, defaultProject.qualityTier),
      labourModel: readChoice(raw.labourModel ?? legacy?.labour_model, labourModels, defaultProject.labourModel),
      builtUpAreaSqFt: nonNegative(raw.builtUpAreaSqFt ?? raw.area, defaultProject.builtUpAreaSqFt),
      plotAreaSqFt: nonNegative(raw.plotAreaSqFt, defaultProject.plotAreaSqFt),
      targetRatePerSqFt: targetRate !== null && targetRate > 0 ? targetRate : undefined,
      floors: Math.max(1, nonNegative(raw.floors, defaultProject.floors)),
      floorHeight: nonNegative(raw.floorHeight, defaultProject.floorHeight),
      groundFloorCoverage: nonNegative(raw.groundFloorCoverage, defaultProject.groundFloorCoverage),
      bedroomCount: nonNegative(raw.bedroomCount, defaultProject.bedroomCount),
      bathroomCount: nonNegative(raw.bathroomCount, defaultProject.bathroomCount),
      kitchenCount: nonNegative(raw.kitchenCount, defaultProject.kitchenCount),
      doorCount: nonNegative(raw.doorCount, defaultProject.doorCount),
      windowCount: nonNegative(raw.windowCount, defaultProject.windowCount),
    },
    modifiers: {
      gstPercent: projectNumber(modifiers.gstPercent) ?? defaultModifiers.gstPercent,
      contractorProfitPercent: projectNumber(modifiers.contractorProfitPercent) ?? defaultModifiers.contractorProfitPercent,
      contingencyPercent: projectNumber(modifiers.contingencyPercent) ?? defaultModifiers.contingencyPercent,
      rateVolatility: readChoice(modifiers.rateVolatility, volatility, defaultModifiers.rateVolatility),
    },
    overrides: Object.fromEntries(allowedRates),
  };
}

export function readSavedEstimateTotal(inputs: unknown, columnTotal: unknown) {
  const saved = projectRecord(projectRecord(inputs).estimateSettings);
  const candidate = projectNumber(saved.totalCost) ?? projectNumber(columnTotal);
  return candidate !== null && candidate >= 0 ? candidate : null;
}

export function readSavedProject(row: SavedProjectRow): SavedProject {
  const inputs = projectRecord(row.inputs);
  const settings = projectRecord(inputs.estimateSettings);
  const draft = readProjectDraft(inputs, settings.modifiers ?? row.modifiers ?? inputs.modifiers, settings.overrides ?? inputs.overrides, row);
  if (Array.isArray(inputs.stageProgress)) draft.progress = readStageProgress(inputs.stageProgress);
  if (inputs.targetRatePerSqFt !== null && draft.project.targetRatePerSqFt === undefined) {
    draft.project.targetRatePerSqFt = defaultTargetRatePerSqFt;
  }
  return {
    id: row.id,
    revision: row.updated_at,
    savedTotal: readSavedEstimateTotal(inputs, row.total_cost),
    draft,
  };
}

export function writeSavedInputs(draft: ProjectDraft, totalCost: number, previous?: unknown) {
  const inputs = projectRecord(previous);
  return {
    ...inputs,
    ...draft.project,
    ...(draft.progress !== undefined && { stageProgress: draft.progress }),
    targetRatePerSqFt: draft.project.targetRatePerSqFt ?? null,
    ...(Object.hasOwn(inputs, 'area') && { area: draft.project.builtUpAreaSqFt }),
    estimateSettings: {
      ...projectRecord(inputs.estimateSettings),
      modifiers: draft.modifiers,
      overrides: draft.overrides,
      totalCost,
    },
  };
}
