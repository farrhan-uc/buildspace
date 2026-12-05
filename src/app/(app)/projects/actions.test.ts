import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteSavedProject } from './actions';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), from: vi.fn(), admin: vi.fn(), revalidate: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({ auth: { getUser: mocks.getUser }, from: mocks.from }),
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.admin }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));

const projectId = '6934cc27-a33b-4412-a3cb-8d5828c0863a';
const userId = '131983f0-ef2b-424d-9e08-1d5ecbbc8546';
const prefix = `${userId}/${projectId}`;

function mockProjectDelete(data: { id: string } | null) {
  const query = {
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data, error: null }),
  };
  mocks.from.mockReturnValue(query);
  return query;
}

describe('deleteSavedProject', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: userId } } });
  });

  it('requires a signed-in owner and skips storage if the project cannot be deleted', async () => {
    const query = mockProjectDelete(null);
    expect(await deleteSavedProject(projectId)).toBe('missing');
    expect(query.eq.mock.calls).toEqual([['id', projectId], ['user_id', userId]]);
    expect(mocks.admin).not.toHaveBeenCalled();

    mocks.getUser.mockResolvedValue({ data: { user: null } });
    expect(await deleteSavedProject(projectId)).toBe('expired');
    expect(query.delete).toHaveBeenCalledTimes(1);
  });

  it('removes the deleted project’s private attachments and refreshes its routes', async () => {
    mockProjectDelete({ id: projectId });
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://storage.example.test');
    vi.stubEnv('SUPABASE_SECRET_KEY', 'test-key');
    const stagePath = `${prefix}/site-preparation`;
    const remove = vi.fn().mockResolvedValue({ error: null });
    const list = vi.fn()
      .mockResolvedValueOnce({ data: [{ id: null, name: 'site-preparation' }], error: null })
      .mockResolvedValueOnce({ data: [{ id: 'photo', name: 'photo.webp' }, { id: 'receipt', name: 'bill.pdf' }], error: null });
    mocks.admin.mockReturnValue({ storage: { from: () => ({ list, remove }) } });
    try {
      expect(await deleteSavedProject(projectId)).toBe('deleted');
      expect(list.mock.calls.map(([path]) => path)).toEqual([prefix, stagePath]);
      expect(remove).toHaveBeenCalledWith([`${stagePath}/photo.webp`, `${stagePath}/bill.pdf`]);
      expect(mocks.revalidate.mock.calls).toEqual([['/dashboard'], [`/projects/${projectId}`]]);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
