import { ClipboardList, Layers3, MapPinned } from 'lucide-react';
import { stageFactories } from '@/engine';

const features = [
  { icon: Layers3, title: stageFactories.length + ' costed stages', description: 'From excavation to finishing' },
  { icon: MapPinned, title: 'Quote-based budgeting', description: 'Use your local contractor’s rate' },
  { icon: ClipboardList, title: 'Itemized material bills', description: 'See quantities, labour and rates' },
];

export function Features() {
  return (
    <section id="features" className="home-container home-benefits" aria-label="Estimate features">
      {features.map(({ icon: Icon, title, description }) => (
        <div className="home-benefit" key={title}>
          <span className="home-benefit-icon"><Icon size={23} strokeWidth={1.65} aria-hidden="true" /></span>
          <div><p>{title}</p><span>{description}</span></div>
        </div>
      ))}
    </section>
  );
}
