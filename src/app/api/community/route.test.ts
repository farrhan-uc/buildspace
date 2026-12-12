import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from './route';

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser }, rpc }),
}));

const id = '00000000-0000-4000-8000-000000000001';
const url = 'https://example.test/api/community';
const action = (op: string, payload: object) => new Request(url, {
  method: 'POST', body: JSON.stringify({ op, payload }),
});

beforeEach(() => {
  vi.resetAllMocks();
  getUser.mockResolvedValue({ data: { user: { id } } });
});

describe('community API boundaries', () => {
  it('requires a session before listing posts or changing data', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await GET(new Request(url))).status).toBe(401);
    expect((await POST(action('like', { id, active: true }))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('rejects an upload reservation from an unverified account', async () => {
    const result = await POST(action('reserve_file', { name: 'site.png', mime: 'image/png', bytes: 10 }));
    expect(result.status).toBe(403);
    expect(await result.json()).toEqual({ error: 'phone' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('maps database rate-limit and phone-verification rejections to clear responses', async () => {
    rpc.mockResolvedValueOnce({ error: { message: 'limit' } }).mockResolvedValueOnce({ error: { message: 'phone' } });
    const payload = { id, body: 'Available on Friday', author_id: 'injected' };
    expect((await POST(action('comment', payload))).status).toBe(429);
    expect(rpc).toHaveBeenCalledWith('community_write', { op: 'comment', payload: { id, body: payload.body } });
    expect((await POST(action('comment', payload))).status).toBe(403);
  });

  it('rejects an invalid or oversized write before calling the database', async () => {
    expect((await POST(action('comment', { id, body: 'x'.repeat(1001) }))).status).toBe(400);
    expect((await POST(action('comment', { id, body: 'x'.repeat(24001) }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
});
