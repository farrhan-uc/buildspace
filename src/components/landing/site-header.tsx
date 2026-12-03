'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Calculator, CircleHelp, HardHat, Layers3, ListChecks, LogIn, Store } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { NavigationMenu } from '@/components/navigation-menu';
import { getAuthPageHref, toolDestinations } from '@/lib/tool-return';
import { Logo } from './logo';

const links = [
  { href: '#stages', label: '13 Stages', icon: Layers3 },
  { href: '#estimator', label: 'Estimator', icon: Calculator },
  { href: '/service-providers', label: toolDestinations['/service-providers'], icon: HardHat },
  { href: '/suppliers', label: toolDestinations['/suppliers'], icon: Store },
  { href: '#workflow', label: 'How it works', icon: ListChecks },
  { href: '#faq', label: 'FAQ', icon: CircleHelp },
] as const;

export function SiteHeader() {
  const { locale, t } = useLanguage();
  const header = useRef<HTMLElement>(null);
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    const sections = links.filter(({ href }) => href.startsWith('#'))
      .map(({ href }) => ({ href, element: document.getElementById(href.slice(1)) }));
    let frame = 0;

    function updateSection() {
      frame = 0;
      const atPageEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 3;
      const threshold = atPageEnd ? window.innerHeight : (header.current?.offsetHeight ?? 72) + 52;
      let active = '';
      let closest = -Infinity;

      for (const { href, element } of sections) {
        const top = element?.getBoundingClientRect().top;
        if (top !== undefined && top <= threshold && top > closest) {
          active = href;
          closest = top;
        }
      }

      setActiveSection(active);
    }

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(updateSection);
    }

    updateSection();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const navigation = links.map(({ href, label, icon: Icon }) => {
    const content = <><Icon size={16} aria-hidden="true" />{href === '#stages' ? <span lang={locale}>{t('stageGuide')}</span> : label}</>;
    return href.startsWith('#')
      ? <a key={href} className="build-nav-link" href={href} aria-current={activeSection === href ? 'location' : undefined}>{content}</a>
      : <Link key={href} className="build-nav-link" href={getAuthPageHref('/login', href)} prefetch={false}>{content}</Link>;
  });

  return (
    <header className="build-header build-header-public" ref={header}>
      <div className="build-header-inner">
        <Link href="/" className="build-header-brand" aria-label="BuildSpace home"><Logo /></Link>
        <nav className="build-header-nav" aria-label="Primary">{navigation}</nav>
        <div className="build-header-actions">
          <Link className="build-header-action build-header-secondary" href="/login">Sign in</Link>
          <Link className="build-header-action build-header-primary" href="/signup">
            Start a project <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="build-header-compact">
          <a className="build-header-quick-link" href="#stages" aria-current={activeSection === '#stages' ? 'location' : undefined}>
            <Layers3 size={16} aria-hidden="true" /><span lang={locale}>{t('stageGuide')}</span>
          </a>
          <NavigationMenu>
            <nav aria-label="Primary mobile" className="build-nav-panel-links">{navigation}</nav>
            <div className="build-nav-panel-actions">
              <Link className="build-header-action build-header-primary" href="/signup">
                Start a project <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
              <Link className="build-header-action build-header-secondary" href="/login">
                <LogIn aria-hidden="true" size={16} />Sign in
              </Link>
            </div>
          </NavigationMenu>
        </div>
      </div>
    </header>
  );
}
