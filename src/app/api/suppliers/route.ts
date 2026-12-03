import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { findLocalSuppliers, resolveSupplierArea } from '@/lib/supplier-search';
import { parseSupplierSearch, type SupplierArea, type SupplierSearchError } from '@/lib/suppliers';

export const maxDuration = 30;

function failure(error: SupplierSearchError, status: number, area?: SupplierArea) {
  return NextResponse.json({ error, area }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
  const search = parseSupplierSearch(await request.json().catch(() => null));
  if (!search) return failure('invalid', 400);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return failure('unauthorized', 401);

  let area: SupplierArea | null = null;
  try {
    area = await resolveSupplierArea(search.location);
    if (!area) return failure('area-not-found', 404);
    return NextResponse.json(await findLocalSuppliers(area, search), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return failure('unavailable', 503, area ?? undefined);
  }
}
