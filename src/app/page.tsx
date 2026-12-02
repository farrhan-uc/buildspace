import './home.css';
import { SiteHeader } from '@/components/landing/site-header';
import { Hero } from '@/components/landing/hero';
import { Features } from '@/components/landing/features';
import { Stages } from '@/components/landing/stages';
import { Workflow } from '@/components/landing/workflow';
import { Faq } from '@/components/landing/faq';
import { ClosingCta, SiteFooter } from '@/components/landing/closing';
import { EstimatePreview } from '@/components/landing/estimate-preview';

export default function HomePage() {
  return (
    <div className="buildspace-home">
      <a className="home-skip" href="#main-content">Skip to content</a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <Features />
        <Stages />
        <section id="estimator" className="home-estimator" aria-labelledby="estimator-heading">
          <div className="home-container home-estimator-layout">
            <div className="home-estimator-intro home-reveal">
              <p className="home-eyebrow">Quick estimator</p>
              <h2 id="estimator-heading">Give your plans<br /> <em>a price.</em></h2>
              <p>Enter your built-up area for an estimate using BuildSpace’s Kota assumptions, or enter a contractor’s quoted rate to see a breakdown of that budget.</p>
            </div>
            <EstimatePreview />
          </div>
        </section>
        <Workflow />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
