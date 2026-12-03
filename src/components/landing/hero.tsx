'use client';

import { useLanguage } from '@/components/language-provider';
import Image from 'next/image';
import { ArrowDown, ArrowUpRight, MapPin } from 'lucide-react';

export function Hero() {
  const { l, locale } = useLanguage();
  return (
    <section className="home-container home-hero" aria-labelledby="hero-heading">
      <div className="home-hero-copy">
        <p className="home-location home-enter"><MapPin size={14} aria-hidden="true" /> {l("Built for Rajasthan", "राजस्थान के लिए बनाया गया")}</p>
        <h1 id="hero-heading" className="home-enter home-enter-title">
          {locale === 'hi' ? <>जानें, घर बनाने में <em>कितना खर्च आएगा।</em></> : <>Know what it<br className="home-hero-break" /> costs to <em>build.</em></>}
        </h1>
        <p className="home-hero-description home-enter home-enter-description">
          {l("Plan all 13 stages of your build, from the first footing to the final coat of paint, with a budget based on your area and rate.", "नींव से आखिरी पेंट तक, निर्माण के सभी 13 चरणों की योजना अपने क्षेत्रफल और ठेकेदार की दर के आधार पर बनाएँ।")}
        </p>
        <div className="home-hero-actions home-enter home-enter-actions">
          <a className="home-button home-button-accent" href="#estimator">
            {l("Try the estimator", "लागत का अनुमान लगाएँ")} <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a className="home-text-link" href="#stages"><ArrowDown size={17} aria-hidden="true" /> {l("Explore the stages", "निर्माण के चरण देखें")}</a>
        </div>
      </div>
      <figure className="home-hero-figure">
        <div className="home-hero-image">
          <Image
            src="/images/buildspace/kota-home.webp"
            alt={l("Contemporary sandstone family home with a terracotta jali screen and landscaped courtyard", "टेराकोटा की जाली और हरियाली वाले आँगन के साथ बलुआ पत्थर का आधुनिक घर")}
            fill
            priority
            sizes="(max-width: 860px) 92vw, (max-width: 1450px) 55vw, 730px"
          />
        </div>
        <figcaption>
          <span><MapPin size={13} aria-hidden="true" /> {l("Kota, Rajasthan", "कोटा, राजस्थान")}</span>
          <span>{l("Concept render", "घर का कल्पित रूप")}</span>
        </figcaption>
      </figure>
    </section>
  );
}
