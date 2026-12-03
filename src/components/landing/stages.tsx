import Image from 'next/image';
import { ArrowDown, ArrowUpRight, Check, Plus } from 'lucide-react';
import type { StageResult } from '@/engine';
import { constructionPhases, constructionStages, type ConstructionStage } from './content';
import { currency, quantityFormat, rateFormat, type PlanningBudget } from './planning-budget';

const stageNumbers = new Map(constructionStages.map(({ key }, index) => [key, index + 1]));

function StageCard({ stage, cost }: { stage: ConstructionStage; cost?: StageResult }) {
  const heading = stage.key + '-heading';

  return (
    <article id={stage.key} className="home-stage-card" aria-labelledby={heading}>
      <div className="home-stage-photo">
        <Image src={stage.image} alt={stage.alt} fill sizes="(max-width: 620px) 92vw, (max-width: 920px) 46vw, 29vw" />
      </div>
      <div className="home-stage-copy">
        <div className="home-stage-meta">
          <p className="home-stage-range">Stage {String(stageNumbers.get(stage.key)).padStart(2, '0')}</p>
          {cost && <span>{quantityFormat.format(cost.percentOfProject)}% of works</span>}
        </div>
        <h4 id={heading}>{stage.label}</h4>
        <p className="home-stage-description">{stage.description}</p>
        <div className="home-stage-cost">
          <span>Stage allowance</span>
          <strong>{cost ? `≈ ${currency.format(cost.subtotal)}` : '—'}</strong>
        </div>
        <details className="home-stage-details">
          <summary aria-label={`Scope, costs and checks for ${stage.label}`}>
            Scope, costs &amp; checks <Plus size={17} aria-hidden="true" />
          </summary>
          <div className="home-stage-detail-body">
            <div>
              <h5>Work covered</h5>
              <ul>{stage.scope.map((line) => <li key={line}>{line}</li>)}</ul>
            </div>
            <div>
              <h5>Typical materials &amp; equipment</h5>
              <p>{stage.materials.join(' · ')}</p>
            </div>
            {cost && (
              <div>
                <h5>Modelled cost items</h5>
                <dl className="home-stage-items">
                  {cost.items.map((item) => (
                    <div key={item.itemId}>
                      <dt>{item.name}</dt>
                      <dd>{currency.format(item.total)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <div>
              <h5>What moves the cost</h5>
              <p>{stage.costDrivers}</p>
            </div>
            <div>
              <h5>What to check on site</h5>
              <ul className="home-stage-checks">
                {stage.checks.map((check) => (
                  <li key={check}><Check size={15} aria-hidden="true" /><span>{check}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      </div>
    </article>
  );
}

export function Stages({ budget }: { budget: PlanningBudget }) {
  return (
    <section id="stages" className="home-container home-section home-build-guide" aria-labelledby="stages-heading">
      <div className="home-section-head">
        <div>
          <p className="home-eyebrow">13-stage build guide</p>
          <h2 id="stages-heading">Every stage, <em>budgeted.</em></h2>
        </div>
        <p>Compare scope, materials and site checks alongside an approximate budget for each stage.</p>
      </div>
      <div className="home-guide-tools">
        <nav aria-label="Jump to a build phase">
          {constructionPhases.map(({ key, name }) => (
            <a key={key} href={`#phase-${key}`}>{name}<ArrowDown size={14} aria-hidden="true" /></a>
          ))}
        </nav>
        <div className="home-guide-budget">
          <p>
            {budget.estimate
              ? `${budget.isExample ? 'Example' : 'Your estimate'} · ${quantityFormat.format(budget.area)} sq ft · ${rateFormat.format(budget.rate)}/sq ft`
              : 'Enter a valid area and rate to view stage costs'}
          </p>
          <a className="home-text-link" href="#estimator">Edit estimate <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <p className="home-guide-note">
        Stage amounts cover modelled materials and labour before allowances. Coordinate concealed plumbing and electrical work with your site schedule.
      </p>
      {constructionPhases.map((phase, index) => (
        <section key={phase.key} id={`phase-${phase.key}`} className="home-guide-phase" aria-labelledby={`phase-${phase.key}-heading`}>
          <div className="home-guide-phase-heading">
            <div>
              <h3 id={`phase-${phase.key}-heading`}>{phase.name}</h3>
              <p>{phase.description}</p>
            </div>
            {budget.estimate && <p className="home-phase-cost">Phase allowance <strong>≈ {currency.format(budget.phaseTotals[index].value)}</strong></p>}
          </div>
          <div className="home-stage-grid">
            {phase.stages.map((stage) => <StageCard stage={stage} cost={budget.stagesByKey.get(stage.key)} key={stage.key} />)}
          </div>
        </section>
      ))}
      <p className="home-guide-reference">
        For permits and project-specific requirements, consult your local authority and design team.
        {' '}<a href="https://www.bis.gov.in/guide-for-homeowners-and-homebuyers/?lang=en">BIS homeowner guides <ArrowUpRight size={13} aria-hidden="true" /></a>
      </p>
    </section>
  );
}
