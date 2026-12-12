import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and a server-side Supabase secret.');
  process.exit(1);
}

const client = createClient(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { data: paths, error } = await client.rpc('community_orphans');
if (error) throw new Error(`Community cleanup could not list expired paths: ${error.message}`);

if (paths.length) {
  const { error: removeError } = await client.storage.from('buildspace-community').remove(paths);
  if (removeError) throw new Error(`Community storage cleanup failed: ${removeError.message}`);

  const { error: reservationError } = await client.from('feed_uploads').delete().in('path', paths);
  if (reservationError) throw new Error(`Community reservation cleanup failed: ${reservationError.message}`);
}

console.log(`Processed ${paths.length} expired community paths.`);
