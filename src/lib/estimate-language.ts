import type { StageKey } from '@/components/landing/content';
import { hindiStages } from '@/components/landing/stage-translations';
import type { BillOfMaterials, ProjectSettings, StageResult } from '@/engine';
import type { Locale } from './i18n';

export function estimateStageName(stage: StageResult, locale: Locale) {
  return locale === 'hi' && Object.hasOwn(hindiStages, stage.stageKey)
    ? hindiStages[stage.stageKey as StageKey].label
    : stage.name;
}

export const hindiBillUnits = {
  cementBags: 'सीमेंट (बैग)',
  steelKg: 'स्टील (किलो)',
  sandCft: 'रेत (घन फुट)',
  aggregateCft: 'गिट्टी (घन फुट)',
  bricksNos: 'ईंटें (संख्या)',
} satisfies Record<keyof BillOfMaterials, string>;

export const hindiModifiers = {
  gstPercent: 'जीएसटी',
  contractorProfitPercent: 'ठेकेदार का मुनाफ़ा',
  contingencyPercent: 'आकस्मिक खर्च',
  rateVolatility: 'दर में उतार-चढ़ाव',
} satisfies Record<keyof ProjectSettings, string>;

export const hindiVolatility = {
  stable: 'स्थिर',
  moderate: 'मध्यम',
  high: 'अधिक',
} satisfies Record<ProjectSettings['rateVolatility'], string>;
