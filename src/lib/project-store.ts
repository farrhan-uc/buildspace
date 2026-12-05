import { create, createStore, type StateCreator } from 'zustand';
import { buildEstimate, defaultModifiers, defaultProject, type ProjectInput, type ProjectSettings } from '@/engine';
import { defaultTargetRatePerSqFt, newProjectRateOverrides } from '@/engine/rates';
import type { ProjectDraft } from './saved-project';

export type RateOverrideMap = Record<string, number>;

type ProjectStore = {
  project: ProjectInput;
  modifiers: ProjectSettings;
  overrides: RateOverrideMap;
  estimate: ReturnType<typeof buildEstimate>;
  setField: <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) => void;
  setModifier: <K extends keyof ProjectSettings>(key: K, value: ProjectSettings[K]) => void;
  setOverride: (materialKey: string, value: number) => void;
  setProject: (patch: Partial<ProjectInput>) => void;
  setDraft: (draft: ProjectDraft) => void;
  resetDefault: () => void;
};

const refreshEstimate = (project: ProjectInput, overrides: RateOverrideMap, modifiers: ProjectSettings) =>
  buildEstimate(project, overrides, modifiers);

function draftState({ project, modifiers, overrides }: ProjectDraft) {
  return { project, modifiers, overrides, estimate: refreshEstimate(project, overrides, modifiers) };
}

function sampleDraft() {
  return {
    project: { ...defaultProject, targetRatePerSqFt: defaultTargetRatePerSqFt },
    modifiers: { ...defaultModifiers, gstPercent: 0 },
    overrides: { ...newProjectRateOverrides },
  };
}

const projectState = (initial: ProjectDraft = sampleDraft()): StateCreator<ProjectStore> => (set, get) => ({
  ...draftState(initial),

  setField: (key, value) => {
    const project = { ...get().project, [key]: value };
    set({ project, estimate: refreshEstimate(project, get().overrides, get().modifiers) });
  },

  setModifier: (key, value) => {
    const modifiers = { ...get().modifiers, [key]: value };
    set({ modifiers, estimate: refreshEstimate(get().project, get().overrides, modifiers) });
  },

  setOverride: (materialKey, value) => {
    const overrides = { ...get().overrides, [materialKey]: Number(value) || 0 };
    set({ overrides, estimate: refreshEstimate(get().project, overrides, get().modifiers) });
  },

  setProject: (patch) => {
    const project = { ...get().project, ...patch };
    set({ project, estimate: refreshEstimate(project, get().overrides, get().modifiers) });
  },

  setDraft: (draft) => set(draftState(draft)),
  resetDefault: () => set(draftState(sampleDraft())),
});

export const useProjectStore = create<ProjectStore>(projectState());
export const createProjectStore = (draft: ProjectDraft) => createStore<ProjectStore>(projectState(draft));
