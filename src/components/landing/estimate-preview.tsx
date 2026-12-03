'use client';

import { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Calculator } from 'lucide-react';
import { Noto_Sans_Devanagari } from 'next/font/google';
import Link from 'next/link';
import { useLanguage } from '@/components/language-provider';
import { defaultProject } from '@/engine';
import { estimatorLabels, guideLabels } from './planning-labels';
import { currency, exampleRate, getPlanningBudget, maximumArea, minimumArea, rateFormat } from './planning-budget';
import { hindiPhases } from './stage-translations';
import { Stages } from './stages';

const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], preload: false, variable: '--font-guide-hindi' });

export function EstimatePreview({ inWorkspace = false }: { inWorkspace?: boolean }) {
  const { locale } = useLanguage();
  const labels = estimatorLabels[locale];
  const prefix = useId();
  const [areaInput, setAreaInput] = useState(String(defaultProject.builtUpAreaSqFt));
  const [rateInput, setRateInput] = useState('');
  const budget = useMemo(() => getPlanningBudget(areaInput, rateInput), [areaInput, rateInput]);
  const { estimate, isExample, validArea, validRate } = budget;
  const allowances = estimate ? estimate.projectTotal - estimate.totalBeforeModifiers : 0;
  const guide = <Stages budget={budget} />;
  const GuideArrow = inWorkspace ? ArrowUp : ArrowDown;
  const layout = inWorkspace ? 'home-planning-tools home-planning-tools-workspace' : 'home-planning-tools';

  return (
    <div className={`${layout} ${devanagari.variable}`} lang={locale}>
      {inWorkspace && <h1 className="sr-only">{guideLabels[locale].pageTitle}</h1>}
      {inWorkspace && guide}
      <section id="estimator" className="home-estimator" aria-labelledby="estimator-heading">
        <div className="home-container home-estimator-layout">
          <div className="home-estimator-intro">
            <p className="home-eyebrow">{labels.title}</p>
            <h2 id="estimator-heading">{labels.heading} <em>{labels.headingAccent}</em></h2>
            <p>{labels.description}</p>
            <a className="home-text-link home-estimator-jump" href="#stages"><GuideArrow size={17} aria-hidden="true" /> {labels.jump}</a>
          </div>
          <div className="home-calculator">
            <div className="home-calc-inputs">
              <p className="home-calc-title"><Calculator size={19} aria-hidden="true" /> {labels.inputs}</p>
              <div className="home-calc-fields">
                <div>
                  <label htmlFor={prefix + '-area'}>{labels.area}<span className="sr-only">{labels.areaAccessibleUnit}</span></label>
                  <div className="home-calc-field">
                    <input
                      id={prefix + '-area'}
                      type="number"
                      inputMode="numeric"
                      min={minimumArea}
                      max={maximumArea}
                      step={1}
                      value={areaInput}
                      onChange={(event) => setAreaInput(event.target.value)}
                      aria-invalid={!validArea}
                      aria-describedby={!validArea ? prefix + '-area-error' : undefined}
                    />
                    <span aria-hidden="true">{labels.squareFeet}</span>
                  </div>
                  {!validArea && <p id={prefix + '-area-error'} className="home-calc-error">{labels.areaError}</p>}
                </div>
                <div>
                  <label htmlFor={prefix + '-rate'}>{labels.rate} <span className="sr-only">{labels.rateAccessibleUnit} </span>{labels.optional}</label>
                  <div className="home-calc-field">
                    <input
                      id={prefix + '-rate'}
                      type="number"
                      inputMode="decimal"
                      min={0.01}
                      step="any"
                      value={rateInput}
                      placeholder={String(exampleRate)}
                      onChange={(event) => setRateInput(event.target.value)}
                      aria-invalid={!validRate}
                      aria-describedby={prefix + (validRate ? '-rate-hint' : '-rate-error')}
                    />
                    <span aria-hidden="true">₹ {labels.perSquareFoot}</span>
                  </div>
                  {validRate
                    ? <p id={prefix + '-rate-hint'} className="home-calc-hint">{labels.rateHint(rateFormat.format(exampleRate))}</p>
                    : <p id={prefix + '-rate-error'} className="home-calc-error">{labels.rateError}</p>}
                </div>
              </div>
              <Link className="home-text-link home-calc-link" href={inWorkspace ? '/projects/new' : '/signup'}>
                {labels.create} <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="home-calc-results">
              <div aria-live="polite" aria-atomic="true" className="home-calc-total">
                <p>{isExample ? labels.illustrativeBudget : labels.quoteBudget}</p>
                <strong>{estimate ? currency.format(estimate.projectTotal) : '—'}</strong>
                {estimate && <span>{rateFormat.format(budget.rate)} {labels.perSquareFoot}</span>}
              </div>
              {estimate && (
                <div className="home-calc-breakdown">
                  <div aria-hidden="true" className="home-calc-chart">
                    {budget.phaseTotals.map(({ key, value }) => <span key={key} style={{ flexGrow: value }} />)}
                  </div>
                  <ul aria-label={labels.breakdown}>
                    {budget.phaseTotals.map(({ key, name, value }) => (
                      <li key={key}><span><i aria-hidden="true" />{locale === 'hi' ? hindiPhases[key].name : name}</span><b>{currency.format(value)}</b></li>
                    ))}
                    <li className="home-calc-allowances"><span>{labels.allowances}</span><b>{currency.format(allowances)}</b></li>
                  </ul>
                </div>
              )}
              <p className="home-calc-note">{labels.note}</p>
            </div>
          </div>
        </div>
      </section>
      {!inWorkspace && guide}
    </div>
  );
}
