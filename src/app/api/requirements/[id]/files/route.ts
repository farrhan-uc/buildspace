import { createClient as createAdmin } from '@supabase/supabase-js';
import sharp from 'sharp';
import { createClient } from '@/lib/supabase/server';
import { isProjectId } from '@/lib/project-path';
import { isRequirementPdf, isRequirementSlot, requirementBucket, requirementFileLimit, requirementSlots } from '@/lib/requirement-files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const responseHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin' };
type Context = { params: { id: string } };
function json(body: object, status = 200) { return Response.json(body, { status, headers: responseHeaders }); }

async function access(id: string, mode: 'read' | 'upload' | 'remove' = 'read') {
  if (!isProjectId(id)) return json({ error: 'Requirement not found.' }, 404);
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user || user.is_anonymous) return json({ error: 'Sign in to continue.' }, 401);
  const { data: post, error } = await client.from('requirement_posts').select('id,owner_id,status').eq('id', id).maybeSingle();
  if (error) return json({ error: 'Feed storage is not ready.' }, 503);
  if (!post || (mode !== 'read' && post.owner_id !== user.id)) return json({ error: 'Requirement not found or you do not own it.' }, 404);
  if (mode === 'upload' && post.status !== 'draft') return json({ error: 'Upload attachments before publishing.' }, 409);
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) return json({ error: 'File storage has not been configured.' }, 503);
  const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: bucket } = await admin.storage.getBucket(requirementBucket);
  if (!bucket || bucket.public) return json({ error: 'Private file storage is not ready.' }, 503);
  return { storage: admin.storage.from(requirementBucket) };
}

export async function GET(request: Request, { params }: Context) {
  const id = params.id;
  const result = await access(id);
  if (result instanceof Response) return result;
  const slot = new URL(request.url).searchParams.get('slot');
  if (slot === null) {
    const { data, error } = await result.storage.list(id, { limit: requirementSlots.length });
    return error ? json({ error: 'Could not list the attachments.' }, 502) : json({ files: (data ?? []).map(({name}) => name).filter(isRequirementSlot) });
  }
  if (!isRequirementSlot(slot)) return json({ error: 'File not found.' }, 404);
  const { data, error } = await result.storage.download(id + '/' + slot);
  if (error || !data) return json({ error: 'File not found.' }, 404);
  const pdf = slot === 'document.pdf';
  return new Response(data, { headers: {
    ...responseHeaders,
    'Content-Type': pdf ? 'application/octet-stream' : 'image/webp',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': (pdf ? 'attachment' : 'inline') + '; filename="' + slot + '"',
  }});
}

function isCrossSite(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  return site === 'cross-site' || (origin !== null && origin !== new URL(request.url).origin);
}

export async function POST(request: Request, { params }: Context) {
  if (isCrossSite(request)) return json({ error: 'Invalid request origin.' }, 403);
  const id = params.id;
  const accessResult = await access(id, 'upload');
  if (accessResult instanceof Response) return accessResult;
  if (Number(request.headers.get('content-length')) > requirementFileLimit + 16384) return json({ error: 'Maximum file size is 3 MB.' }, 413);
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  const slot = form?.get('slot');
  if (!isRequirementSlot(slot) || !(file instanceof File) || file.size < 1 || file.size > requirementFileLimit) return json({ error: 'Pick a supported file up to 3 MB.' }, 400);
  const pdf = slot === 'document.pdf';
  let bytes: Buffer = Buffer.from(await file.arrayBuffer());
  try {
    if (pdf) {
      if (file.type !== 'application/pdf' || !isRequirementPdf(bytes)) return json({ error: 'Pick a valid PDF.' }, 400);
    } else {
      const formats: Record<string, string> = { 'image/jpeg':'jpeg', 'image/png':'png', 'image/webp':'webp' };
      const image = sharp(bytes, { limitInputPixels: 28_000_000 });
      const metadata = await image.metadata();
      if (!formats[file.type] || metadata.format !== formats[file.type] || (metadata.pages ?? 1) > 1) return json({ error: 'Pick a JPG, PNG or WebP photo.' }, 400);
      bytes = await image.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({quality: 82}).toBuffer();
    }
  } catch {
    return json({ error: 'The file could not be read.' }, 400);
  }
  const { error } = await accessResult.storage.upload(id + '/' + slot, bytes, { contentType: pdf ? 'application/pdf' : 'image/webp', upsert: true, cacheControl: '0' });
  return error ? json({ error: 'Upload failed. Your draft is still saved.' }, 502) : json({ file: slot }, 201);
}


export async function DELETE(request: Request, { params }: Context) {
  if (isCrossSite(request)) return json({ error: 'Invalid request origin.' }, 403);
  const slot = new URL(request.url).searchParams.get('slot');
  if (!isRequirementSlot(slot)) return json({ error: 'File not found.' }, 404);
  const result = await access(params.id, 'remove');
  if (result instanceof Response) return result;
  const { error } = await result.storage.remove([params.id + '/' + slot]);
  return error ? json({ error: 'Could not remove the attachment. Try again.' }, 502) : json({ removed: slot });
}
