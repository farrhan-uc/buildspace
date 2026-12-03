'use client';

import { useLanguage } from '@/components/language-provider';
import { ClipboardList, Layers3, MapPinned } from 'lucide-react';
import { stageFactories } from '@/engine';

const features = [
  { icon: Layers3, title: [stageFactories.length + ' costed stages', `${stageFactories.length} चरणों का खर्च`], description: ['From excavation to finishing', 'खुदाई से फिनिशिंग तक'] },
  { icon: MapPinned, title: ['Quote-based budgeting', 'ठेकेदार की दर पर बजट'], description: ['Use your local contractor’s rate', 'अपने स्थानीय ठेकेदार की दर भरें'] },
  { icon: ClipboardList, title: ['Itemized material bills', 'सामग्री का पूरा हिसाब'], description: ['See quantities, labour and rates', 'मात्रा, मज़दूरी और दरें देखें'] },
] as const;

export function Features() {
  const { l } = useLanguage();
  return (
    <section id="features" className="home-container home-benefits" aria-label={l("Estimate features", "लागत अनुमान की सुविधाएँ")}>
      {features.map(({ icon: Icon, title, description }) => (
        <div className="home-benefit" key={title[0]}>
          <span className="home-benefit-icon"><Icon size={23} strokeWidth={1.65} aria-hidden="true" /></span>
          <div><p>{l(title[0], title[1])}</p><span>{l(description[0], description[1])}</span></div>
        </div>
      ))}
    </section>
  );
}
