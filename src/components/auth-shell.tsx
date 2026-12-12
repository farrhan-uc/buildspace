'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HardHat, Layers3, LayoutDashboard, LogOut, MessagesSquare, Plus, Settings, Sparkles, Store } from 'lucide-react';
import { CommunityNotifications } from '@/components/community/notifications';
import { supabase, getCurrentUser } from '@/lib/supabase';
import { Logo } from '@/components/landing/logo';
import { useLanguage } from '@/components/language-provider';
import { LocaleToggle } from '@/components/locale-switcher';
import { NavigationMenu } from '@/components/navigation-menu';
import { getAuthPageHref, getPostLoginPath } from '@/lib/tool-return';

const appLinks = [
  { href: '/stages', label: 'stageGuide', icon: Layers3 },
  { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { href: '/feed', label: 'community', icon: MessagesSquare },
  { href: '/service-providers', label: 'serviceProviders', icon: HardHat },
  { href: '/suppliers', label: 'materials', icon: Store },
  { href: '/visualizer', label: 'visualizer', icon: Sparkles },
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
      if (!user && !isPublic) router.replace(getAuthPageHref('/login', pathname));
      else if (user && ['/login', '/signup'].includes(pathname)) {
        router.replace(getPostLoginPath(new URLSearchParams(window.location.search).get('next')));
      }
      else setReady(true);
    });

    return () => { active = false; };
  }, [pathname, router]);

  if (!ready) return <div role="status" className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">{t('checkingAccess')}</div>;
  if (publicRoutes.includes(pathname)) return <>{children}</>;

  const stageGuideActive = pathname === '/stages' || pathname.startsWith('/stages/');
  const navigation = appLinks.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      className="build-nav-link"
      aria-current={pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined}
    >
      <Icon size={16} aria-hidden="true" />
      {t(label)}
    </Link>
  ));
  const newProject = (
    <Link href="/projects/new" className="build-header-action build-header-primary">
      <Plus size={16} aria-hidden="true" />{t('newProject')}
    </Link>
  );

  return (
    <div className="min-h-screen bg-ink text-paper">
      <a href="#app-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brass focus:px-4 focus:py-2 focus:text-slate-950">{t('skipContent')}</a>
      <header className="build-header build-header-workspace">
        <div className="build-header-inner">
          <Link href="/stages" aria-label={t('stageGuideLink')} className="build-header-brand"><Logo /></Link>
          <nav aria-label={t('appNav')} className="build-header-nav">{navigation}</nav>
          <div className="build-header-actions">
            <div className="build-header-desktop">{newProject}</div>
            <div className="build-header-compact">
              <Link href="/stages" className="build-header-quick-link" aria-label={t('stageGuide')} aria-current={stageGuideActive ? 'page' : undefined}>
                <Layers3 size={16} aria-hidden="true" /><span>{t('stageGuide')}</span>
              </Link>
              <NavigationMenu label={t('menu')}>
                <nav aria-label={t('mobileAppNav')} className="build-nav-panel-links">{navigation}</nav>
                <div className="build-nav-panel-actions">{newProject}</div>
              </NavigationMenu>
            </div>
            {(pathname.startsWith('/feed')||pathname.startsWith('/profile'))&&<CommunityNotifications />}
            <LocaleToggle className="build-locale-toggle" />
            <button
              type="button"
              className="build-header-action build-header-secondary build-header-signout"
              aria-label={t('signOut')}
              onClick={async () => {
                await supabase.auth.signOut();
                router.replace('/login');
                router.refresh();
              }}
            >
              <LogOut size={16} aria-hidden="true" /><span>{t('signOut')}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="app-main">{children}</main>
    </div>
  );
}
