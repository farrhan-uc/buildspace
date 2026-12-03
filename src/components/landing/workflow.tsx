'use client';

import { useLanguage } from '@/components/language-provider';
import { FileDown, Ruler, SlidersHorizontal } from 'lucide-react';

const steps = [
  { icon: Ruler, title: ['Describe the build', 'घर की जानकारी भरें'], text: ['Enter your plot, built-up area, floors and finish level.', 'प्लॉट, निर्मित क्षेत्रफल, मंज़िलों और फिनिशिंग की जानकारी भरें।'] },
  { icon: SlidersHorizontal, title: ['Make the rates yours', 'अपनी दरें तय करें'], text: ['Edit material and labour rates to reflect your own supplier and contractor quotes.', 'सप्लायर और ठेकेदार से मिली दरों के अनुसार सामग्री और मज़दूरी की दरें बदलें।'] },
  { icon: FileDown, title: ['Share your estimate', 'अनुमान साझा करें'], text: ['Export the line items as a CSV and look up suppliers in the same workspace.', 'खर्च की सूची CSV में डाउनलोड करें और वहीं से सप्लायर ढूँढें।'] },
] as const;

export function Workflow() {
  const { l, t } = useLanguage();
  return (
    <section id="workflow" className="home-container home-section" aria-labelledby="workflow-heading">
      <div className="home-section-head home-reveal">
        <div>
          <p className="home-eyebrow">{t('howItWorks')}</p>
          <h2 id="workflow-heading">{l("From brief to", "योजना से")} <em>{l("budget.", "बजट तक।")}</em></h2>
        </div>
      </div>
      <ol className="home-workflow">
        {steps.map(({ icon: Icon, title, text }) => (
          <li className="home-reveal" key={title[0]}>
            <Icon size={25} strokeWidth={1.65} aria-hidden="true" />
            <h3>{l(title[0], title[1])}</h3>
            <p>{l(text[0], text[1])}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
