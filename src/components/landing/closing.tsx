import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from './logo';

export function ClosingCta() {
  return (
    <section className="home-container home-closing" aria-labelledby="closing-heading">
      <div>
        <h2 id="closing-heading">Ready to plan your build?</h2>
        <p>Save your estimates and adjust them as quotes come in.</p>
      </div>
      <Link href="/signup" className="home-button home-button-dark">
        Start a project <ArrowUpRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="home-container home-footer">
      <Link href="/" className="home-brand" aria-label="BuildSpace home"><Logo /></Link>
      <p>© {new Date().getFullYear()} BuildSpace</p>
      <Link href="/login">Sign in</Link>
    </footer>
  );
}
