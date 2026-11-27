import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { callbackPath } from '@/lib/recovery';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = await callbackPath(url.searchParams, async (code) => {
    const client = await createClient();
    return client.auth.exchangeCodeForSession(code);
  });
  const response = NextResponse.redirect(new URL(path, url.origin));
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
