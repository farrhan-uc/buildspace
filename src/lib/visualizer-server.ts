import { isIP } from 'node:net';
import sharp from 'sharp';
import { createClient } from '@/lib/supabase/server';
import { getImageProvider, ImageProviderError } from './imageProvider';
import { imageLimit, imageTypes, promptLimit, ratios, styles, type GenerationOptions, type VisualizerError } from './visualizer';

const headers = { 'Cache-Control': 'private, no-store' };
const maxBody = imageLimit + 32 * 1024;
const mimeFormats = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' } as const;
type Operation = 'generate' | 'suggest';
const limits = { generate: { max: 6, window: 600_000 }, suggest: { max: 12, window: 300_000 } };
const attempts = new Map<string, { expires: number; used: number }>();

function errorResponse(code: VisualizerError, retryAfter?: number) {
  const statuses: Record<VisualizerError, number> = {
    image: 400, size: 413, prompt: 400, options: 400, unsafe: 422, rate_limit: 429,
    auth: 401, setup: 503, timeout: 504, failed: 502,
  };
  return Response.json({ error: code }, {
    status: statuses[code],
    headers: retryAfter ? { ...headers, 'Retry-After': String(retryAfter) } : headers,
  });
}

function reserve(request: Request, operation: Operation, amount: number) {
  const address = (request.headers.get('x-vercel-forwarded-for') ?? request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  const key = `${operation}:${isIP(address) ? address : 'local'}`;
  const now = Date.now();
  const limit = limits[operation];
  if (attempts.size >= 1024) {
    for (const [id, entry] of attempts) if (entry.expires <= now) attempts.delete(id);
    if (!attempts.has(key) && attempts.size >= 4096) return 60;
  }
  let entry = attempts.get(key);
  if (!entry || entry.expires <= now) {
    entry = { expires: now + limit.window, used: 0 };
    attempts.set(key, entry);
  }
  if (entry.used + amount > limit.max) return Math.max(1, Math.ceil((entry.expires - now) / 1000));
  entry.used += amount;
  return 0;
}

async function readUpload(request: Request) {
  const type = request.headers.get('content-type') ?? '';
  if (!type.toLowerCase().startsWith('multipart/form-data;') || !request.body) throw new ImageProviderError('image');
  if (Number(request.headers.get('content-length')) > maxBody) throw new ImageProviderError('size');

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBody) {
        await reader.cancel().catch(() => {});
        throw new ImageProviderError('size');
      }
      chunks.push(value);
    }
    return await new Response(new Uint8Array(Buffer.concat(chunks, total)), { headers: { 'Content-Type': type } }).formData();
  } catch (error) {
    if (error instanceof ImageProviderError || request.signal.aborted) throw error;
    throw new ImageProviderError('image');
  } finally {
    reader.releaseLock();
  }
}

function readGeneration(form: FormData): GenerationOptions {
  const raw = form.get('prompt');
  const prompt = typeof raw === 'string' ? raw.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim() : '';
  if (!prompt || prompt.length > promptLimit) throw new ImageProviderError('prompt');
  const style = styles.find((value) => value === form.get('style'));
  const aspectRatio = ratios.find((value) => value === form.get('aspectRatio'));
  const n = ['1', '2', '3'].find((value) => value === form.get('n'));
  if (!style || !aspectRatio || !n) throw new ImageProviderError('options');
  return { prompt, style, aspectRatio, n: Number(n) };
}

async function normalizeImage(file: FormDataEntryValue | null) {
  if (!file || typeof file === 'string' || !file.size) throw new ImageProviderError('image');
  if (file.size > imageLimit) throw new ImageProviderError('size');
  const mime = imageTypes.find((type) => type === file.type);
  if (!mime) throw new ImageProviderError('image');
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 });
    const metadata = await image.metadata();
    if (metadata.format !== mimeFormats[mime] || (metadata.pages ?? 1) > 1) throw new ImageProviderError('image');
    return await image.rotate().resize(1920, 1920, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
  } catch {
    throw new ImageProviderError('image');
  }
}

async function resultImage(buffer: Buffer) {
  const image = sharp(buffer, { limitInputPixels: 12_000_000 });
  // Three base64 previews must still fit Vercel's response cap.
  let encoded = await image.webp({ quality: 87 }).toBuffer();
  if (encoded.byteLength > 950_000) encoded = await image.webp({ quality: 74 }).toBuffer();
  if (encoded.byteLength > 950_000) encoded = await image.resize(1152, 1152, { fit: 'inside' }).webp({ quality: 70 }).toBuffer();
  if (encoded.byteLength > 950_000) throw new ImageProviderError('failed');
  return `data:image/webp;base64,${encoded.toString('base64')}`;
}

export async function handleVisualizer(request: Request, operation: Operation) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return errorResponse('auth');

    const form = await readUpload(request);
    const options = operation === 'generate' ? readGeneration(form) : undefined;
    const imageBuffer = await normalizeImage(form.get('image'));
    const provider = getImageProvider();
    const retryAfter = reserve(request, operation, options?.n ?? 1);
    if (retryAfter) return errorResponse('rate_limit', retryAfter);

    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(operation === 'generate' ? 242_000 : 58_000)]);
    try {
      await provider.moderate({ imageBuffer, prompt: options?.prompt, signal });
      if (options) {
        const results = await provider.generateImage({ imageBuffer, ...options, signal });
        return Response.json({ images: await Promise.all(results.map(resultImage)) }, { headers });
      }
      const suggestions = await provider.suggest({ imageBuffer, locale: form.get('locale') === 'hi' ? 'hi' : 'en', signal });
      return Response.json({ suggestions }, { headers });
    } catch (error) {
      if (!request.signal.aborted && signal.aborted) return errorResponse('timeout');
      throw error;
    }
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499, headers });
    return errorResponse(error instanceof ImageProviderError ? error.code : 'failed');
  }
}
