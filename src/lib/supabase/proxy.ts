import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const publicRoutes = ['/', '/login', '/signup', '/forgot-password', '/auth/callback'];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  const isPublic = publicRoutes.includes(request.nextUrl.pathname);
  if (!user && request.nextUrl.pathname === '/reset-password') {
    return NextResponse.redirect(new URL('/forgot-password?link=invalid', request.url));
  }
  if (!user && !isPublic) return NextResponse.redirect(new URL('/login', request.url));
  if (user && ['/login', '/signup'].includes(request.nextUrl.pathname)) return NextResponse.redirect(new URL('/dashboard', request.url));
  return response;
}
