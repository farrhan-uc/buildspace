'use server';

import { revalidatePath } from 'next/cache';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { buildEstimate } from '@/engine';
import { isProjectId, projectPath } from '@/lib/project-path';
import { projectNumber, projectRecord, readProjectDraft, writeSavedInputs, type ProjectDraft } from '@/lib/saved-project';
import { createClient } from '@/lib/supabase/server';
import { readStageProgress } from '@/lib/project-progress';
import { trackerBucket } from '@/lib/tracker-files';

async function removeProjectFiles(userId: string, projectId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return false;
  const admin = createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const storage = admin.storage.from(trackerBucket);
  const prefix = `${userId}/${projectId}`;
  const { data: folders, error } = await storage.list(prefix, { limit: 100 });
  if (error) return /bucket not found/i.test(error.message);
  const removed = await Promise.all(folders.filter(({ id }) => id === null).map(async ({ name }) => {
    const stagePath = `${prefix}/${name}`;
    while (true) {
      const { data: files, error: listError } = await storage.list(stagePath, { limit: 100 });
      if (listError) return false;
      if (!files.length) return true;
      const { error: removeError } = await storage.remove(files.map((file) => `${stagePath}/${file.name}`));
      if (removeError) return false;
      if (files.length < 100) return true;
    }
  }));
  return removed.every(Boolean);
}

export async function deleteSavedProject(id: string): Promise<'deleted' | 'files-pending' | 'missing' | 'expired' | 'error'> {
  if (!isProjectId(id)) return 'missing';
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'expired';
  const { data, error } = await supabase.from('projects').delete().eq('id', id).eq('user_id', user.id).select('id').maybeSingle();
  if (error) return 'error';
  revalidatePath('/dashboard');
  revalidatePath(projectPath(id));
  if (!data) return 'missing';
  const removed = await removeProjectFiles(user.id, id).catch(() => false);
  if (!removed) console.error('Could not clean up storage after deleting project', id);
  return removed ? 'deleted' : 'files-pending';
}

type SaveRequest = {
  id: string;
  expectedRevision?: string | null;
  draft: ProjectDraft;
};

type SaveResult =
  | { status: 'saved'; id: string; revision: string; total: number; draft: ProjectDraft }
  | { status: 'invalid' | 'expired' | 'conflict' | 'error' };

type WriteData = {
  name: string;
  inputs: ReturnType<typeof writeSavedInputs>;
  updated_at: string;
  total_cost?: number;
  modifiers?: ProjectDraft['modifiers'];
};

export async function saveProjectEstimate(request: SaveRequest): Promise<SaveResult> {
  if (!isProjectId(request?.id)) return { status: 'invalid' };
  const { id, expectedRevision } = request;
  const supplied = projectRecord(request.draft?.project);
  const area = projectNumber(supplied.builtUpAreaSqFt);
  const name = typeof supplied.projectName === 'string' ? supplied.projectName.trim().slice(0, 120) : '';
  if (!name || area === null || area <= 0) return { status: 'invalid' };
  if (expectedRevision !== undefined && expectedRevision !== null &&
    (typeof expectedRevision !== 'string' || !Number.isFinite(Date.parse(expectedRevision)))) {
    return { status: 'invalid' };
  }

  const draft = readProjectDraft(supplied, request.draft.modifiers, request.draft.overrides);
  if (request.draft.progress !== undefined) draft.progress = readStageProgress(request.draft.progress);
  draft.project.projectName = name;
  const estimate = buildEstimate(draft.project, draft.overrides, draft.modifiers);
  if (!Number.isSafeInteger(estimate.projectTotal) || estimate.projectTotal < 0) return { status: 'invalid' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { status: 'expired' };
  const userId = user.id;

  let previous: Record<string, unknown> | undefined;
  if (expectedRevision !== undefined) {
    const { data, error } = await supabase.from('projects').select('*').eq('id', id).eq('user_id', userId).maybeSingle();
    if (error) return { status: 'error' };
    if (!data || data.updated_at !== expectedRevision) return { status: 'conflict' };
    previous = data;
  }

  const previousTime = expectedRevision ? Date.parse(expectedRevision) : 0;
  const revision = new Date(Math.max(Date.now(), previousTime + 1)).toISOString();
  const values: WriteData = {
    name,
    inputs: writeSavedInputs(draft, estimate.projectTotal, previous?.inputs),
    updated_at: revision,
  };
  if (!previous || Object.hasOwn(previous, 'total_cost')) values.total_cost = estimate.projectTotal;
  if (!previous || Object.hasOwn(previous, 'modifiers')) values.modifiers = draft.modifiers;

  function write() {
    const table = supabase.from('projects');
    if (expectedRevision === undefined) {
      return table.insert({ ...values, id, user_id: userId }).select('id,updated_at').maybeSingle();
    }
    const update = table.update(values).eq('id', id).eq('user_id', userId);
    return (expectedRevision === null ? update.is('updated_at', null) : update.eq('updated_at', expectedRevision))
      .select('id,updated_at').maybeSingle();
  }

  let result = await write();
  // Projects created on the original schema keep estimate details in the JSON input column.
  while (result.error?.code === 'PGRST204' || result.error?.code === '42703') {
    const column = (['total_cost', 'modifiers'] as const).find((key) => Object.hasOwn(values, key) && result.error?.message.includes(key));
    if (!column) break;
    delete values[column];
    result = await write();
  }

  if (expectedRevision === undefined && result.error?.code === '23503' && result.error.message.includes('projects_user_id_fkey')) {
    const profile = await supabase.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });
    if (!profile.error) result = await write();
  }

  if (result.error?.code === '23505') return { status: 'conflict' };
  if (result.error) return { status: 'error' };
  if (!result.data) return { status: expectedRevision === undefined ? 'error' : 'conflict' };

  revalidatePath('/dashboard');
  revalidatePath(projectPath(id));
  return { status: 'saved', id, revision: result.data.updated_at ?? revision, total: estimate.projectTotal, draft };
}
