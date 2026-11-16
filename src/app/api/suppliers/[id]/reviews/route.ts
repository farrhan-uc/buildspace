import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
});

export async function POST(request: Request, { params }: { params: { id: string } }) {
  if (!z.string().uuid().safeParse(params.id).success) {
    return NextResponse.json({ error: 'Invalid supplier.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Choose a rating from 1 to 5.' }, { status: 400 });
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a rating from 1 to 5.' }, { status: 400 });

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return NextResponse.json({ error: 'Sign in to rate a supplier.' }, { status: 401 });

  const { error } = await supabase.from('supplier_reviews').upsert({
    supplier_id: params.id,
    user_id: user.id,
    rating: parsed.data.rating,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'supplier_id,user_id' });

  if (error) return NextResponse.json({ error: 'Your rating could not be saved. Check that the supplier is approved and try again.' }, { status: 503 });
  return NextResponse.json({ saved: true });
}
