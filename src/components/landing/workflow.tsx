import { FileDown, Ruler, SlidersHorizontal } from 'lucide-react';

const steps = [
  { icon: Ruler, title: 'Describe the build', text: 'Enter your plot, built-up area, floors and finish level.' },
  { icon: SlidersHorizontal, title: 'Make the rates yours', text: 'Edit material and labour rates to reflect your own supplier and contractor quotes.' },
  { icon: FileDown, title: 'Share your estimate', text: 'Export the line items as a CSV and look up suppliers in the same workspace.' },
];

export function Workflow() {
  return (
    <section id="workflow" className="home-container home-section" aria-labelledby="workflow-heading">
      <div className="home-section-head home-reveal">
        <div>
          <p className="home-eyebrow">How it works</p>
          <h2 id="workflow-heading">From brief to <em>budget.</em></h2>
        </div>
      </div>
      <ol className="home-workflow">
        {steps.map(({ icon: Icon, title, text }) => (
          <li className="home-reveal" key={title}>
            <Icon size={25} strokeWidth={1.65} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
