import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const decisionSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['approve', 'publish', 'reject']),
});
const reviewPageSize = 20;

async function getAdminSession() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || user?.app_metadata?.role !== 'admin') return { supabase, user: null };
  return { supabase, user };
}

export async function GET(request: Request) {
  const { user } = await getAdminSession();
  if (!user) return NextResponse.json({ error: 'Admin access is required.' }, { status: 403 });

  const parsedPage = z.coerce.number().int().min(1).max(10000).safeParse(
    new URL(request.url).searchParams.get('page') ?? '1',
  );
  if (!parsedPage.success) return NextResponse.json({ error: 'Invalid review page.' }, { status: 400 });

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: 'Supplier review is not configured. Set the server-only Supabase service role key.' }, { status: 503 });

  const { data, error, count } = await admin.from('suppliers')
    .select('id, name, category, phone, whatsapp, address, city, district, postal_code, website, description, created_at', { count: 'exact' })
    .eq('approval_status', 'pending')
    .order('created_at', { ascending: true })
    .range((parsedPage.data - 1) * reviewPageSize, parsedPage.data * reviewPageSize - 1);
  if (error) return NextResponse.json({ error: 'Could not load supplier submissions.' }, { status: 503 });

  return NextResponse.json({
    suppliers: data,
    total: count ?? 0,
    page: parsedPage.data,
    pageSize: reviewPageSize,
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAdminSession();
  if (!user) return NextResponse.json({ error: 'Admin access is required.' }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Choose a valid review action.' }, { status: 400 });
  }
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a valid review action.' }, { status: 400 });

  const { data, error } = await supabase.rpc('set_supplier_verification', {
    p_supplier_id: parsed.data.id,
    p_status: parsed.data.action === 'reject' ? 'rejected' : 'approved',
    p_verified: parsed.data.action === 'approve',
  });
  if (error) return NextResponse.json({ error: 'Supplier review could not be saved.' }, { status: 503 });
  if (!data) return NextResponse.json({ error: 'This supplier was already reviewed or no longer exists.' }, { status: 409 });

  return NextResponse.json({ reviewed: true });
}
