'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Calculator, CircleHelp, HardHat, Layers3, ListChecks, LogIn, Sparkles, Store } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { LocaleToggle } from '@/components/locale-switcher';
import { NavigationMenu } from '@/components/navigation-menu';
import { getAuthPageHref } from '@/lib/tool-return';
import { Logo } from './logo';

const links = [
  { href: '#stages', label: 'stageGuide', icon: Layers3 },
  { href: '#estimator', label: 'estimator', icon: Calculator },
  { href: '/service-providers', label: 'serviceProviders', icon: HardHat },
  { href: '/suppliers', label: 'materials', icon: Store },
  { href: '/visualizer', label: 'visualizer', icon: Sparkles },
  { href: '#workflow', label: 'howItWorks', icon: ListChecks },
  { href: '#faq', label: 'faq', icon: CircleHelp },
] as const;

export function SiteHeader() {
  const { l, t } = useLanguage();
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
    const content = <><Icon size={16} aria-hidden="true" />{t(label)}</>;
    return href.startsWith('#')
      ? <a key={href} className="build-nav-link" href={href} aria-current={activeSection === href ? 'location' : undefined}>{content}</a>
      : <Link key={href} className="build-nav-link" href={getAuthPageHref('/login', href)} prefetch={false}>{content}</Link>;
  });

  return (
    <header className="build-header build-header-public" ref={header}>
      <div className="build-header-inner">
        <Link href="/" className="build-header-brand" aria-label={t('homeLink')}><Logo /></Link>
        <nav className="build-header-nav" aria-label={l('Primary', 'मुख्य नेविगेशन')}>{navigation}</nav>
        <div className="build-header-actions">
          <div className="build-header-desktop">
            <Link className="build-header-action build-header-secondary" href="/login">{t('signIn')}</Link>
            <Link className="build-header-action build-header-primary" href="/signup">
              {t('startProject')} <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <LocaleToggle className="build-locale-toggle" />
          <div className="build-header-compact">
            <a className="build-header-quick-link" href="#stages" aria-label={t('stageGuide')} aria-current={activeSection === '#stages' ? 'location' : undefined}>
              <Layers3 size={16} aria-hidden="true" /><span>{t('stageGuide')}</span>
            </a>
            <NavigationMenu label={t('menu')}>
              <nav aria-label={t('mobileNav')} className="build-nav-panel-links">{navigation}</nav>
              <div className="build-nav-panel-actions">
                <Link className="build-header-action build-header-primary" href="/signup">
                  {t('startProject')} <ArrowUpRight aria-hidden="true" size={16} />
                </Link>
                <Link className="build-header-action build-header-secondary" href="/login">
                  <LogIn aria-hidden="true" size={16} />{t('signIn')}
                </Link>
              </div>
            </NavigationMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
