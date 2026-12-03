import Image from 'next/image';
import { ArrowDown, ArrowUpRight, MapPin } from 'lucide-react';

export function Hero() {
  return (
    <section className="home-container home-hero" aria-labelledby="hero-heading">
      <div className="home-hero-copy">
        <p className="home-location home-enter"><MapPin size={14} aria-hidden="true" /> Built for Rajasthan</p>
        <h1 id="hero-heading" className="home-enter home-enter-title">
          Know what it<br className="home-hero-break" /> costs to <em>build.</em>
        </h1>
        <p className="home-hero-description home-enter home-enter-description">
          Plan all 13 stages of your build, from the first footing to the final coat of paint, with a budget based on your area and rate.
        </p>
        <div className="home-hero-actions home-enter home-enter-actions">
          <a className="home-button home-button-accent" href="#estimator">
            Try the estimator <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a className="home-text-link" href="#stages"><ArrowDown size={17} aria-hidden="true" /> Explore the stages</a>
        </div>
      </div>
      <figure className="home-hero-figure">
        <div className="home-hero-image">
          <Image
            src="/images/buildspace/kota-home.webp"
            alt="Contemporary sandstone family home with a terracotta jali screen and landscaped courtyard"
            fill
            priority
            sizes="(max-width: 860px) 92vw, (max-width: 1450px) 55vw, 730px"
          />
        </div>
        <figcaption>
          <span><MapPin size={13} aria-hidden="true" /> Kota, Rajasthan</span>
          <span>Concept render</span>
        </figcaption>
      </figure>
    </section>
  );
}
