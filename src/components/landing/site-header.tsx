import Link from 'next/link';
import { ArrowUpRight, Menu } from 'lucide-react';
import { Logo } from './logo';
import { MobileNav } from './mobile-nav';

const links = [
  { href: '#stages', label: 'Build stages' },
  { href: '#workflow', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
];

export function SiteHeader() {
  return (
    <header className="home-header">
      <div className="home-container home-header-inner">
        <Link href="/" className="home-brand" aria-label="BuildSpace home"><Logo /></Link>
        <nav className="home-desktop-nav" aria-label="Primary">
          {links.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="home-header-actions">
          <Link className="home-sign-in" href="/login">Sign in</Link>
          <Link className="home-button home-button-dark home-header-cta" href="/signup">
            Start a project <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <MobileNav>
          <summary aria-label="Menu"><Menu aria-hidden="true" size={23} /></summary>
          <nav aria-label="Primary mobile">
            {links.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
            <Link href="/login">Sign in</Link>
            <Link href="/signup">Start a project <ArrowUpRight aria-hidden="true" size={16} /></Link>
          </nav>
        </MobileNav>
      </div>
    </header>
  );
}
