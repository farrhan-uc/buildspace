import Image from 'next/image';
import { Plus } from 'lucide-react';
import { constructionPhases } from './content';

export function Stages() {
  return (
    <section id="stages" className="home-container home-section" aria-labelledby="stages-heading">
      <div className="home-section-head home-reveal">
        <div>
          <p className="home-eyebrow">The build stages</p>
          <h2 id="stages-heading">From ground to <em>home.</em></h2>
        </div>
        <p>See which work goes into each phase of your estimate.</p>
      </div>
      <div className="home-stage-grid">
        {constructionPhases.map((phase) => (
          <article className="home-stage-card home-reveal" key={phase.key}>
            <div className="home-stage-photo">
              <Image src={phase.image} alt={phase.alt} fill sizes="(max-width: 620px) 92vw, (max-width: 1450px) 32vw, 430px" />
            </div>
            <div className="home-stage-copy">
              <p className="home-stage-range">{phase.range}</p>
              <h3>{phase.name}</h3>
              <p>{phase.description}</p>
              <details className="home-stage-details">
                <summary>What’s included <Plus size={17} aria-hidden="true" /></summary>
                <ul>{phase.stages.map(({ key, label }) => <li key={key}>{label}</li>)}</ul>
              </details>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
