import { Plus } from 'lucide-react';
import { faqs } from './content';

export function Faq() {
  return (
    <section id="faq" className="home-container home-faq" aria-labelledby="faq-heading">
      <div>
        <p className="home-eyebrow">FAQ</p>
        <h2 id="faq-heading">Good to <em>know.</em></h2>
      </div>
      <div>
        {faqs.map(({ q, a }) => (
          <details key={q}>
            <summary>{q}<Plus size={20} aria-hidden="true" /></summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
