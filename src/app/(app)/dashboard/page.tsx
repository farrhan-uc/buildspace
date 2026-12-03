import { createClient } from '@/lib/supabase/server';
import { DashboardContent } from './dashboard-content';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: projects } = user
    ? await supabase.from('projects').select('id, name, inputs, total_cost, updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(6)
    : { data: [] };
  const name = user?.user_metadata?.name;
  const displayName = (typeof name === 'string' && name) || user?.email?.split('@')[0];

  return <DashboardContent projects={projects ?? []} name={displayName} />;
}
