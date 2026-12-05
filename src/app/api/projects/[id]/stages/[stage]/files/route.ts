import { randomUUID } from 'node:crypto';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { isProjectId } from '@/lib/project-path';
import { isTrackerStage, readStageProgress, trackerDate } from '@/lib/project-progress';
import { createClient } from '@/lib/supabase/server';
import { readTrackerFile, trackerBucket, trackerFileLimit, trackerImageTypes, trackerObjectKey, trackerReceiptTypes, trackerStageFileLimit } from '@/lib/tracker-files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };
type Context = { params: { id: string; stage: string } };

function result(body: object, status = 200) { return Response.json(body, { status, headers }); }
function code(error: unknown) {
  const value = error as { status?: string | number; statusCode?: string | number; message?: string } | null;
  return Number(value?.statusCode ?? value?.status ?? 0);
}

async function access({ params }: Context) {
  if (!isProjectId(params.id) || !isTrackerStage(params.stage)) return result({ error: 'missing' }, 404);
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return result({ error: 'auth' }, 401);
  const { data: project, error } = await client.from('projects').select('inputs').eq('id', params.id).eq('user_id', user.id).maybeSingle();
  if (error) return result({ error: 'failed' }, 502);
  if (!project) return result({ error: 'missing' }, 404);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return result({ error: 'setup' }, 503);
  const admin = createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const saved = readStageProgress(project.inputs?.stageProgress).find((row) => row.key === params.stage);
  return { admin, prefix: `${user.id}/${params.id}/${params.stage}`, receipts: new Set(saved?.expenses.map(({ id }) => id) ?? []) };
}

type Access = Exclude<Awaited<ReturnType<typeof access>>, Response>;

async function getPrivateBucket({ admin }: Access, create: boolean) {
  const { data, error } = await admin.storage.getBucket(trackerBucket);
  if (data) return data.public ? 'failed' : 'ready';
  if (code(error) !== 404 && !/bucket not found/i.test(error?.message ?? '')) return 'failed';
  if (!create) return 'empty';
  const created = await admin.storage.createBucket(trackerBucket, {
    public: false, allowedMimeTypes: trackerReceiptTypes, fileSizeLimit: trackerFileLimit,
  });
  if (!created.error) return 'ready';
  // Another request may have created the bucket first.
  const refreshed = await admin.storage.getBucket(trackerBucket);
  return refreshed.data && !refreshed.data.public ? 'ready' : 'failed';
}

async function listFiles({ admin, prefix, receipts }: Access) {
  const { data, error } = await admin.storage.from(trackerBucket).list(prefix, { limit: trackerStageFileLimit + 1 });
  if (error) return null;
  const files = (data ?? []).flatMap(({ name }) => {
    const file = readTrackerFile(name);
    return file && (!file.expenseId || receipts.has(file.expenseId)) ? [file] : [];
  }).sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  return { files, count: data?.length ?? 0 };
}

export async function GET(request: Request, context: Context) {
  const owner = await access(context);
  if (owner instanceof Response) return owner;
  const query = new URL(request.url).searchParams;
  const key = query.get('key');
  const state = await getPrivateBucket(owner, false);
  if (state === 'failed') return result({ error: 'setup' }, 503);
  if (!key) {
    if (state === 'empty') return result({ files: [] });
    const listed = await listFiles(owner);
    return listed ? result({ files: listed.files }) : result({ error: 'failed' }, 502);
  }
  const file = readTrackerFile(key);
  if (!file || state === 'empty' || (file.expenseId && !owner.receipts.has(file.expenseId))) return result({ error: 'missing' }, 404);
  const inline = !file.expenseId && query.get('preview') === '1';
  const { data, error } = await owner.admin.storage.from(trackerBucket).download(`${owner.prefix}/${file.key}`);
  if (error || !data) return result({ error: 'missing' }, 404);
  return new Response(data, { headers: {
    ...headers,
    'Content-Type': inline ? 'image/webp' : 'application/octet-stream',
    'Content-Disposition': inline ? 'inline' : `attachment; filename="${file.name}"`,
    'X-Content-Type-Options': 'nosniff',
  } });
}

export async function POST(request: Request, context: Context) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return result({ error: 'auth' }, 403);
  const owner = await access(context);
  if (owner instanceof Response) return owner;
  if (Number(request.headers.get('content-length')) > trackerFileLimit + 32_768) return result({ error: 'size' }, 413);
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  const suppliedExpense = form?.get('expenseId');
  const expenseId = typeof suppliedExpense === 'string' && suppliedExpense ? suppliedExpense : null;
  const date = trackerDate(form?.get('date'));
  if (!(file instanceof File) || !file.size || !date || !(expenseId ? trackerReceiptTypes : trackerImageTypes).includes(file.type)) return result({ error: 'invalid' }, 400);
  if (expenseId && !owner.receipts.has(expenseId)) return result({ error: 'unsaved' }, 409);
  if (file.size > trackerFileLimit) return result({ error: 'size' }, 413);

  let data = Buffer.from(await file.arrayBuffer());
  let type = file.type;
  let extension = 'pdf';
  try {
    if (type === 'application/pdf') {
      if (data.subarray(0, 5).toString() !== '%PDF-') return result({ error: 'invalid' }, 400);
    } else {
      const image = sharp(data, { limitInputPixels: 32_000_000 });
      const metadata = await image.metadata();
      const format = type === 'image/jpeg' ? 'jpeg' : type.slice(6);
      if (metadata.format !== format || (metadata.pages ?? 1) !== 1) return result({ error: 'invalid' }, 400);
      if (!expenseId) {
        data = Buffer.from(await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer());
        type = 'image/webp';
        extension = 'webp';
      } else {
        extension = format === 'jpeg' ? 'jpg' : format;
      }
    }
  } catch {
    return result({ error: 'invalid' }, 400);
  }
  if (await getPrivateBucket(owner, true) !== 'ready') return result({ error: 'setup' }, 503);
  const existing = await listFiles(owner);
  if (!existing) return result({ error: 'failed' }, 502);
  if (existing.count >= trackerStageFileLimit) return result({ error: 'full' }, 409);
  const key = trackerObjectKey(file.name, extension, date, expenseId, randomUUID());
  const { error } = await owner.admin.storage.from(trackerBucket).upload(`${owner.prefix}/${key}`, data, { contentType: type, cacheControl: '0', upsert: false });
  return error ? result({ error: 'failed' }, 502) : result({ file: readTrackerFile(key) }, 201);
}

export async function DELETE(request: Request, context: Context) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return result({ error: 'auth' }, 403);
  const owner = await access(context);
  if (owner instanceof Response) return owner;
  const file = readTrackerFile(new URL(request.url).searchParams.get('key') ?? '');
  if (!file || (file.expenseId && !owner.receipts.has(file.expenseId))) return result({ error: 'missing' }, 404);
  if (await getPrivateBucket(owner, false) !== 'ready') return result({ error: 'missing' }, 404);
  const { error } = await owner.admin.storage.from(trackerBucket).remove([`${owner.prefix}/${file.key}`]);
  return error ? result({ error: 'failed' }, 502) : result({ removed: true });
}
