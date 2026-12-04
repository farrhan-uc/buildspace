'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { HouseVisualizer } from '@/components/house-visualizer';

export default function VisualizerPage() {
  const { l } = useLanguage();
  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <Link href="/visualizer" className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-brass">
        <ArrowLeft size={16} aria-hidden="true" /> {l('Back to AI Visualizer', 'AI विज़ुअलाइज़र पर लौटें')}
      </Link>
      <div className="mb-8">
        <div className="text-xs uppercase tracking-[0.3em] text-brass">{l("Stage visualizer", "निर्माण चरणों का दृश्य")}</div>
        <h1 className="mt-3 text-4xl font-semibold text-paper">{l("3D project preview", "प्रोजेक्ट का 3D पूर्वावलोकन")}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <HouseVisualizer />

        <div className="space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-6">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{l("Current build", "मौजूदा निर्माण")}</div>
          <div className="text-3xl font-semibold text-paper">{l("G+0 Family Home", "एक मंज़िला पारिवारिक घर")}</div>
          <div className="text-slate-300">
            {l("A premium 1,000 sq ft reference model for Kota with staged understructure, framing, finishes, and supplier context.", "कोटा के लिए 1,000 वर्ग फुट के घर का उदाहरण, जिसमें नींव, ढाँचे, फिनिशिंग और सामग्री के सप्लायरों की जानकारी शामिल है।")}
          </div>

          <div className="space-y-3 pt-3">
            {[
              [l("Site prep", "साइट की तैयारी"), l("Excavation, layout and soil checks", "खुदाई, निशानदेही और मिट्टी की जाँच")],
              [l("Structure", "ढाँचा"), l("RCC frame and slab sequencing", "आरसीसी ढाँचा और स्लैब बनाने का क्रम")],
              [l("Finishing", "फिनिशिंग"), l("Plaster, paint and fixtures", "प्लास्टर, पेंट और फिटिंग")],
            ].map(([title, text]) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                <div className="text-sm font-medium text-paper">{title}</div>
                <div className="mt-1 text-sm text-slate-300">{text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
