import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthPageHref, getToolDestination, toolReturnCookie, toolReturnCookiePath } from '@/lib/tool-return';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = getToolDestination(url.searchParams.get('next'))
    ?? getToolDestination(request.cookies.get(toolReturnCookie)?.value);
  let destination = next ? getAuthPageHref('/login', next) : '/dashboard';
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && next) destination = next;
  }
  const response = NextResponse.redirect(new URL(destination, url.origin));
  response.cookies.set(toolReturnCookie, '', { path: toolReturnCookiePath, maxAge: 0 });
  return response;
}
