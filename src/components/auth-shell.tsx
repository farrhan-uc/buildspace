'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Box, FileBarChart, Layers3, LayoutDashboard, LogOut, Settings, Store } from 'lucide-react';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Logo } from '@/components/landing/logo';
import { useLanguage } from '@/components/language-provider';

const appLinks = [
  { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { href: '/stages', label: 'stageGuide', icon: Layers3 },
  { href: '/visualizer', label: 'visualizer', icon: Box },
  { href: '/suppliers', label: 'suppliers', icon: Store },
  { href: '/reports', label: 'reports', icon: FileBarChart },
  { href: '/settings', label: 'settings', icon: Settings },
] as const;
const publicRoutes = ['/', '/login', '/signup', '/forgot-password', '/auth/callback'];
export function AuthShell({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;
    getCurrentUser().then((user) => {
      if (!active) return;

      const isPublic = publicRoutes.includes(pathname);
      if (!user && !isPublic) router.replace('/login');
      else if (user && ['/login', '/signup'].includes(pathname)) router.replace('/dashboard');
      else setReady(true);
    });

    return () => { active = false; };
  }, [pathname, router]);

  if (!ready) return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">Checking access…</div>;
  if (publicRoutes.includes(pathname)) return <>{children}</>;

  return (
    <div className="min-h-screen bg-ink text-paper">
      <a href="#app-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brass focus:px-4 focus:py-2 focus:text-slate-950">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
          <Link href="/dashboard" aria-label="BuildSpace dashboard" className="shrink-0 self-start sm:self-auto"><Logo /></Link>
          <nav aria-label="App" className="-mx-1 flex min-w-0 items-center gap-1 overflow-x-auto p-1 text-sm">
            {appLinks.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 py-2 ${active ? 'bg-brass/15 text-brass-dark' : 'text-muted hover:bg-brass/10 hover:text-paper'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className={href === '/stages' ? 'whitespace-nowrap' : 'sr-only lg:not-sr-only'}>{t(label)}</span>
                </Link>
              );
            })}
            <button
              type="button"
              className="ml-2 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-muted"
              onClick={async () => {
                await supabase.auth.signOut();
                router.replace('/login');
                router.refresh();
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t('signOut')}</span>
            </button>
          </nav>
        </div>
      </header>
      <main id="app-main">{children}</main>
    </div>
  );
}
