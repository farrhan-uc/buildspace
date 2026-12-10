import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => {
  const obj = { uid: 'poster', hidden: false, status: 'open', exists: true };
  return { obj, remove: vi.fn(async () => { obj.exists = false; return { error: null }; }) };
});
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.obj.uid ? { id: state.obj.uid } : null } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({
      data: state.obj.hidden ? null : { owner_id: 'poster', status: state.obj.status }, error: null,
    }) }) }) }),
  }),
}));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ storage: {
    getBucket: async () => ({ data: { public: false } }),
    from: () => ({
      remove: state.remove,
      download: async () => state.obj.exists ? { data: new Blob(['test']), error: null } : { data: null, error: 'missing' },
    }),
  } }),
}));
import { DELETE, GET } from './route';

const params = { id: '00000000-0000-4000-8000-000000000123' };
const url = 'https://example.test/api/requirements/' + params.id + '/files?slot=document.pdf';
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.test');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'placeholder');
  state.remove.mockClear();
  Object.assign(state.obj,{uid:'poster',hidden:false,status:'open',exists:true});
});

describe('withdraw a shared attachment', () => {
  it('lets the owner withdraw a published attachment and subsequent member reads cannot download it', async () => {
    state.obj.uid = 'member';
    expect((await GET(new Request(url),{params})).status).toBe(200);
    state.obj.uid = 'poster';
    expect((await DELETE(new Request(url,{method:'DELETE'}),{params})).status).toBe(200);
    expect(state.remove).toHaveBeenCalledWith([params.id + '/document.pdf']);
    state.obj.uid = 'member';
    expect((await GET(new Request(url),{params})).status).toBe(404);
  });
  it('does not let another member remove a file or access a moderated post', async () => {
    state.obj.uid = 'member';
    expect((await DELETE(new Request(url,{method:'DELETE'}),{params})).status).toBe(404);
    expect(state.remove).not.toHaveBeenCalled();
    state.obj.hidden = true;
    expect((await GET(new Request(url),{params})).status).toBe(404);
  });
});
