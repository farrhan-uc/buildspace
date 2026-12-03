import { createClient } from '@/lib/supabase/server';
import { DashboardContent } from './dashboard-content';
import { readSavedProject, summarizeProjects, type SavedProjectRow } from './dashboard-data';
import '../../home.css';
import './dashboard.css';

const projectFields = 'id,name,inputs,updated_at';
const fetchSize = 400;
const pageSize = 8;

async function loadSavedProjects(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  function fetchBatch(fields: string, after?: string) {
    const query = supabase.from('projects')
      .select(fields, after ? undefined : { count: 'exact' })
      .eq('user_id', userId)
      .order('id')
      .limit(fetchSize);

    return after ? query.gt('id', after) : query;
  }

  let fields = projectFields + ',total_cost';
  let first = await fetchBatch(fields);
  if (first.error?.code === '42703') {
    fields = projectFields;
    first = await fetchBatch(fields);
  }
  if (first.error || !first.data || first.count === null) return null;

  const rows = first.data as unknown as SavedProjectRow[];
  while (rows.length < first.count) {
    const batch = await fetchBatch(fields, rows[rows.length - 1]?.id);
    if (batch.error || !batch.data) return null;
    if (!batch.data.length) break;
    rows.push(...batch.data as unknown as SavedProjectRow[]);
  }
  return rows.map(readSavedProject).sort((a, b) =>
    (b.updatedAt ? Date.parse(b.updatedAt) : 0) - (a.updatedAt ? Date.parse(a.updatedAt) : 0));
}

export default async function DashboardPage({ searchParams }: { searchParams: { page?: string | string[] } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const projects = user ? await loadSavedProjects(supabase, user.id) : null;
  const name = user?.user_metadata?.name;
  const displayName = (typeof name === 'string' && name.trim()) || user?.email?.split('@')[0];
  const offsetPage = searchParams.page;
  const requestedPage = typeof offsetPage === 'string' && /^[1-9]\d{0,5}$/.test(offsetPage) ? Number(offsetPage) : 1;
  const pageCount = Math.max(1, Math.ceil((projects?.length ?? 0) / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const offset = (page - 1) * pageSize;

  return (
    <DashboardContent
      name={displayName}
      projects={projects?.slice(offset, offset + pageSize) ?? []}
      summary={projects ? summarizeProjects(projects) : undefined}
      page={page}
      pageCount={pageCount}
      offset={offset}
    />
  );
}
