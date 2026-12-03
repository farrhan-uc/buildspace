import './home.css';
import { SiteHeader } from '@/components/landing/site-header';
import { Hero } from '@/components/landing/hero';
import { Features } from '@/components/landing/features';
import { Workflow } from '@/components/landing/workflow';
import { Faq } from '@/components/landing/faq';
import { ClosingCta, SiteFooter } from '@/components/landing/closing';
import { EstimatePreview } from '@/components/landing/estimate-preview';
import { LocalizedText } from '@/components/localized-text';

export default function HomePage() {
  return (
    <div className="buildspace-home">
      <a className="home-skip" href="#main-content"><LocalizedText en="Skip to content" hi="मुख्य सामग्री पर जाएँ" /></a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <Features />
        <EstimatePreview />
        <Workflow />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
