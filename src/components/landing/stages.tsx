import Image from 'next/image';
import { ArrowDown, ArrowUpRight, Check, Languages, Plus } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { locales, type Locale } from '@/lib/i18n';
import { constructionPhases, constructionStages, type ConstructionStage, type StageKey } from './content';
import { estimatorLabels, guideLabels } from './planning-labels';
import { currency, quantityFormat, rateFormat, type PlanningBudget } from './planning-budget';
import { hindiPhases, hindiStages } from './stage-translations';

const stageNumbers = new Map(constructionStages.map(({ key }, index) => [key, index + 1]));

function StageCard({ stage, cost, locale }: { stage: ConstructionStage & { key: StageKey }; cost?: number; locale: Locale }) {
  const { key, budgetShare, image } = stage;
  const copy = locale === 'hi' ? hindiStages[key] : stage;
  const labels = guideLabels[locale];
  const heading = key + '-heading';

  return (
    <article id={key} className="home-stage-card" aria-labelledby={heading}>
      <div className="home-stage-photo">
        <Image src={image} alt={copy.alt} fill sizes="(max-width: 620px) 92vw, (max-width: 920px) 46vw, 29vw" />
      </div>
      <div className="home-stage-copy">
        <div className="home-stage-meta">
          <p className="home-stage-range">{labels.stage} {String(stageNumbers.get(key)).padStart(2, '0')}</p>
          <span>{labels.share(budgetShare)}</span>
        </div>
        <h4 id={heading}>{copy.label}</h4>
        <p className="home-stage-description">{copy.description}</p>
        <div className="home-stage-cost">
          <span>{labels.stageCost}</span>
          <strong>{cost !== undefined ? `≈ ${currency.format(cost)}` : '—'}</strong>
        </div>
        <details className="home-stage-details">
          <summary aria-label={labels.detailsFor(copy.label)}>
            {labels.details} <Plus size={17} aria-hidden="true" />
          </summary>
          <div className="home-stage-detail-body">
            <div>
              <h5>{labels.scope}</h5>
              <ul>{copy.scope.map((line) => <li key={line}>{line}</li>)}</ul>
            </div>
            <div>
              <h5>{labels.materials}</h5>
              <p>{copy.materials.join(' · ')}</p>
            </div>
            <div>
              <h5>{labels.costDrivers}</h5>
              <p>{copy.costDrivers}</p>
            </div>
            <div>
              <h5>{labels.checks}</h5>
              <ul className="home-stage-checks">
                {copy.checks.map((check) => (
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
  const { locale, setLocale } = useLanguage();
  const labels = guideLabels[locale];
  const units = estimatorLabels[locale];
  const phases = constructionPhases.map((phase) => locale === 'hi' ? { ...phase, ...hindiPhases[phase.key] } : phase);
  const budgetContext = budget.estimate
    ? `${budget.isExample ? labels.example : labels.yourEstimate} · ${quantityFormat.format(budget.area)} ${units.squareFeet} · ${rateFormat.format(budget.rate)}${units.perSquareFoot}`
    : labels.invalidEstimate;

  return (
    <section id="stages" className="home-container home-section home-build-guide" aria-labelledby="stages-heading">
      <div className="home-section-head">
        <div>
          <p className="home-eyebrow">{labels.eyebrow}</p>
          <h2 id="stages-heading">{labels.heading} <em>{labels.headingAccent}</em></h2>
        </div>
        <div className="home-guide-intro">
          <div className="home-guide-language" role="group" aria-label={labels.language}>
            <Languages size={18} aria-hidden="true" />
            {locales.map((option) => (
              <button key={option} type="button" lang={option} aria-pressed={locale === option} onClick={() => setLocale(option)}>
                {option === 'en' ? 'English' : 'हिंदी'}
              </button>
            ))}
          </div>
          <p>{labels.description}</p>
        </div>
      </div>
      <div className="home-guide-tools">
        <nav aria-label={labels.phaseNav}>
          {phases.map(({ key, name }) => (
            <a key={key} href={`#phase-${key}`}>{name}<ArrowDown size={14} aria-hidden="true" /></a>
          ))}
        </nav>
        <div className="home-guide-budget">
          <p>{budgetContext}</p>
          <a className="home-text-link" href="#estimator">{labels.editEstimate} <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <p className="home-guide-note">{labels.note}</p>
      {phases.map((phase, index) => (
        <section key={phase.key} id={`phase-${phase.key}`} className="home-guide-phase" aria-labelledby={`phase-${phase.key}-heading`}>
          <div className="home-guide-phase-heading">
            <div>
              <h3 id={`phase-${phase.key}-heading`}>{phase.name}</h3>
              <p>{phase.description}</p>
            </div>
            {budget.estimate && <p className="home-phase-cost">{labels.phaseCost} <strong>≈ {currency.format(budget.phaseTotals[index].value)}</strong></p>}
          </div>
          <div className="home-stage-grid">
            {phase.stages.map((stage) => <StageCard stage={stage} cost={budget.stagesByKey.get(stage.key)} key={stage.key} locale={locale} />)}
          </div>
        </section>
      ))}
      <p className="home-guide-reference">
        {labels.reference}
        {' '}<a href="https://www.bis.gov.in/guide-for-homeowners-and-homebuyers/?lang=en">{labels.referenceLink} <ArrowUpRight size={13} aria-hidden="true" /></a>
      </p>
    </section>
  );
}
