'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUpRight, Calculator } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/components/language-provider';
import { defaultProject } from '@/engine';
import { estimatorLabels } from './planning-labels';
import { EstimateFields } from './estimate-fields';
import { currency, getPlanningBudget, rateFormat } from './planning-budget';
import { hindiPhases } from './stage-translations';
import { Stages } from './stages';

export function EstimatePreview({ inWorkspace = false }: { inWorkspace?: boolean }) {
  const { locale } = useLanguage();
  const labels = estimatorLabels[locale];
  const [areaInput, setAreaInput] = useState(String(defaultProject.builtUpAreaSqFt));
  const [rateInput, setRateInput] = useState('');
  const budget = useMemo(() => getPlanningBudget(areaInput, rateInput), [areaInput, rateInput]);
  const { estimate, isExample, validArea, validRate } = budget;
  const allowances = estimate ? estimate.projectTotal - estimate.totalBeforeModifiers : 0;

  return (
    <div className="home-planning-tools" lang={locale}>
      <section id="estimator" className={inWorkspace ? 'home-estimator home-container' : 'home-estimator'} aria-labelledby="estimator-heading">
        <div className="home-container home-estimator-layout">
          <div className="home-estimator-intro">
            <p className="home-eyebrow">{labels.title}</p>
            <h2 id="estimator-heading">{labels.heading} <em>{labels.headingAccent}</em></h2>
            <p>{labels.description}</p>
            <a className="home-text-link home-estimator-jump" href="#stages"><ArrowDown size={17} aria-hidden="true" /> {labels.jump}</a>
          </div>
          <div className="home-calculator">
            <div className="home-calc-inputs">
              <p className="home-calc-title"><Calculator size={19} aria-hidden="true" /> {labels.inputs}</p>
              <EstimateFields {...{ areaInput, rateInput, validArea, validRate, setAreaInput, setRateInput }} />
              <Link className="home-text-link home-calc-link" href={inWorkspace ? { pathname: '/projects/new', query: estimate ? { area: areaInput, rate: rateInput } : undefined } : '/signup'}>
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
      <Stages budget={budget} />
    </div>
  );
}
