'use client';

import Image from 'next/image';
import { ArrowDown, Calculator } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { guideLabels } from './planning-labels';

export function StagesIntro() {
  const { l, locale } = useLanguage();

  return (
    <section className="home-container stages-intro" aria-labelledby="stages-intro-heading">
      <div className="stages-intro-copy">
        <p className="home-eyebrow home-enter">{guideLabels[locale].pageTitle}</p>
        <h1 id="stages-intro-heading" className="home-enter home-enter-title">
          {l('From plot', 'खाली प्लॉट से')} <em>{l('to home.', 'तैयार घर तक।')}</em>
        </h1>
        <p className="stages-intro-description home-enter home-enter-description">
          {l(
            'Start with your built-up area and contractor’s rate. Get an approximate budget, then see the work, materials and site checks for all 13 construction stages.',
            'अपना निर्मित क्षेत्रफल और ठेकेदार की दर भरें। अनुमानित बजट देखें और निर्माण के सभी 13 चरणों का काम, ज़रूरी सामग्री और साइट की जाँच समझें।',
          )}
        </p>
        <div className="stages-intro-actions home-enter home-enter-actions">
          <a className="home-button home-button-accent" href="#estimator">
            <Calculator size={18} aria-hidden="true" />
            {l('Estimate my budget', 'बजट का अनुमान लगाएँ')}
          </a>
          <a className="home-text-link" href="#stages">
            <ArrowDown size={17} aria-hidden="true" />
            {l('Explore the 13 stages', 'निर्माण के 13 चरण देखें')}
          </a>
        </div>
      </div>
      <figure className="stages-intro-figure">
        <Image
          src="/images/buildspace/kota-home.webp"
          alt={l(
            'Full exterior of a two-storey sandstone home with a terracotta jali, balcony and landscaped front garden.',
            'टेरेकोटा की जाली, बालकनी और सामने बगीचे के साथ दो मंज़िला बलुआ पत्थर के घर का पूरा बाहरी दृश्य।',
          )}
          fill
          priority
          sizes="(max-width: 760px) 94vw, (max-width: 1480px) 53vw, 738px"
        />
        <figcaption>{l('Kota home concept', 'कोटा के घर का डिज़ाइन')}</figcaption>
      </figure>
    </section>
  );
}
