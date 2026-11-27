import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { restoreEstimate, type SavedRow } from './saved-estimate';

export async function loadEstimate(id: string) {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect('/login');
  const { data, error } = await client.from('projects').select('*')
    .eq('id', id).eq('user_id', user.id).maybeSingle();
  if (error) throw new Error('The estimate could not be loaded.');
  if (!data) notFound();
  return restoreEstimate(data as SavedRow);
}
