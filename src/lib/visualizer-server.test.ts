import sharp from 'sharp';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleVisualizer } from './visualizer-server';

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser } }) }));

const ideas = ['Warm bounce lighting', 'Natural stone wall', 'Lighter timber', 'Soften window shadows', 'Add native plants'];
let png: Buffer;
let address = 1;

beforeAll(async () => {
  png = await sharp({ create: { width: 64, height: 48, channels: 3, background: '#c2ab91' } }).png().toBuffer();
});

beforeEach(() => {
  getUser.mockResolvedValue({ data: { user: { id: 'visualizer-test' } } });
  vi.stubEnv('IMAGE_PROVIDER', 'openai');
  vi.stubEnv('OPENAI_API_KEY', 'server-test-key');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function makeRequest(overrides: Record<string, string> = {}, type = 'image/png', ip = `198.51.100.${address++}`) {
  const body = new FormData();
  body.set('image', new Blob([new Uint8Array(png)], { type }), 'room.png');
  for (const [key, value] of Object.entries({ prompt: 'Warm lighting', style: 'modern', aspectRatio: '3:2', n: '1', locale: 'hi', ...overrides })) {
    body.set(key, value);
  }
  return new Request('https://buildspace.test/api/visualizer/generate', { method: 'POST', body, headers: { 'x-forwarded-for': ip } });
}

describe('Visualizer API', () => {
  it('moderates a still and passes aspect ratio, variation count and preservation instructions to image editing', async () => {
    const mock = vi.fn(async (url: string, init: RequestInit) => {
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer server-test-key');
      if (url.endsWith('/moderations')) return Response.json({ results: [{ flagged: false }] });
      expect(url).toBe('https://api.openai.com/v1/images/edits');
      const form = init.body as FormData;
      expect(form.get('size')).toBe('1536x1024');
      expect(form.get('n')).toBe('3');
      expect(form.get('prompt')).toMatch(/Preserve the original layout, geometry, proportions/);
      expect(form.get('prompt')).toContain('Warm lighting');
      expect(form.get('image[]')).toBeInstanceOf(Blob);
      return Response.json({ data: Array.from({ length: 3 }, () => ({ b64_json: png.toString('base64') })) });
    });
    vi.stubGlobal('fetch', mock);
    const response = await handleVisualizer(makeRequest({ n: '3' }), 'generate');
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const { images } = await response.json();
    expect(images).toHaveLength(3);
    expect(images.every((image: string) => image.startsWith('data:image/webp;base64,'))).toBe(true);
  });

  it('retries a transient provider error once and returns five vision suggestions', async () => {
    let visionCalls = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/moderations')) return Response.json({ results: [{ flagged: false }] });
      expect(JSON.parse(String(init.body)).messages[1].content[0].text).toContain('Hindi');
      if (++visionCalls === 1) return Response.json({}, { status: 503 });
      return Response.json({ choices: [{ message: { content: JSON.stringify({ suggestions: ideas }) } }] });
    }));
    const response = await handleVisualizer(makeRequest(), 'suggest');
    expect(await response.json()).toEqual({ suggestions: ideas });
    expect(visionCalls).toBe(2);
  });

  it('rejects missing auth, invalid metadata, and MIME spoofing before any provider request', async () => {
    const mock = vi.fn();
    vi.stubGlobal('fetch', mock);
    getUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await handleVisualizer(makeRequest(), 'generate')).status).toBe(401);
    expect(await (await handleVisualizer(makeRequest({ n: '4' }), 'generate')).json()).toEqual({ error: 'options' });
    expect(await (await handleVisualizer(makeRequest({ prompt: 'x'.repeat(1201) }), 'generate')).json()).toEqual({ error: 'prompt' });
    expect(await (await handleVisualizer(makeRequest({}, 'image/jpeg'), 'suggest')).json()).toEqual({ error: 'image' });
    expect(mock).not.toHaveBeenCalled();
  });

  it('rejects flagged images and refuses a Gemini stub without sending data', async () => {
    const mock = vi.fn(async () => Response.json({ results: [{ flagged: true }] }));
    vi.stubGlobal('fetch', mock);
    const response = await handleVisualizer(makeRequest(), 'generate');
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: 'unsafe' });
    vi.stubEnv('IMAGE_PROVIDER', 'gemini');
    expect((await handleVisualizer(makeRequest(), 'suggest')).status).toBe(503);
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it('limits charged variations per IP and sends a Retry-After header', async () => {
    const ip = '203.0.113.9';
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/moderations')
      ? Response.json({ results: [{ flagged: false }] })
      : Response.json({ data: [1, 2, 3].map(() => ({ b64_json: png.toString('base64') })) })));
    expect((await handleVisualizer(makeRequest({ n: '3' }, 'image/png', ip), 'generate')).status).toBe(200);
    expect((await handleVisualizer(makeRequest({ n: '3' }, 'image/png', ip), 'generate')).status).toBe(200);
    const limited = await handleVisualizer(makeRequest({}, 'image/png', ip), 'generate');
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
  });

  it('uses Workers AI with configured credentials for moderation, suggestions and FLUX edits', async () => {
    const account = '0123456789abcdef0123456789abcdef';
    vi.stubEnv('IMAGE_PROVIDER', '');
    vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', account);
    vi.stubEnv('CLOUDFLARE_API_TOKEN', 'workers-test-token');
    const seeds = new Set<FormDataEntryValue | null>();
    const mock = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toContain(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/`);
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer workers-test-token');
      if (url.endsWith('/llama-4-scout-17b-16e-instruct')) {
        const body = JSON.parse(String(init.body));
        expect(body.messages[1].content[1].image_url.url).toMatch(/^data:image\/jpeg;base64,/);
        if (body.response_format.json_schema.properties.safe) {
          return Response.json({ success: true, result: { response: '{"safe":true}' } });
        }
        expect(body.messages[1].content[0].text).toContain('Hindi');
        return Response.json({ success: true, result: { response: { suggestions: ideas } } });
      }

      expect(url).toMatch(/\/flux-2-klein-4b$/);
      const form = init.body as FormData;
      const reference = form.get('input_image_0') as Blob;
      const metadata = await sharp(Buffer.from(await reference.arrayBuffer())).metadata();
      expect(metadata.format).toBe('jpeg');
      expect(form.get('width')).toBe('1536');
      expect(form.get('height')).toBe('864');
      expect(form.get('prompt')).toContain('Preserve the original layout, geometry, proportions');
      seeds.add(form.get('seed'));
      return Response.json({ success: true, result: { image: png.toString('base64') } });
    });
    vi.stubGlobal('fetch', mock);

    expect(await (await handleVisualizer(makeRequest(), 'suggest')).json()).toEqual({ suggestions: ideas });
    const generated = await handleVisualizer(makeRequest({ n: '2', aspectRatio: '16:9' }), 'generate');
    expect(generated.status).toBe(200);
    expect((await generated.json()).images).toHaveLength(2);
    expect(seeds.size).toBe(2);
    expect(mock).toHaveBeenCalledTimes(5);
  });

  it('stops Workers AI processing when the provider flags the input or returns no safety decision', async () => {
    vi.stubEnv('IMAGE_PROVIDER', 'workers-ai');
    vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', '0123456789abcdef0123456789abcdef');
    vi.stubEnv('CLOUDFLARE_API_TOKEN', 'workers-test-token');
    const mock = vi.fn(async () => Response.json({ success: true, result: { response: { safe: false } } }));
    mock.mockResolvedValueOnce(Response.json({ success: true, result: { response: { description: 'A house' } } }));
    vi.stubGlobal('fetch', mock);
    expect((await handleVisualizer(makeRequest(), 'generate')).status).toBe(502);
    expect((await handleVisualizer(makeRequest(), 'generate')).status).toBe(422);
    expect(mock).toHaveBeenCalledTimes(2);
  });
});
