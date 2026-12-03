'use client';

import { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Calculator } from 'lucide-react';
import Link from 'next/link';
import { defaultProject } from '@/engine';
import { currency, exampleRate, getPlanningBudget, maximumArea, minimumArea, rateFormat } from './planning-budget';
import { Stages } from './stages';

export function EstimatePreview({ inWorkspace = false }: { inWorkspace?: boolean }) {
  const prefix = useId();
  const [areaInput, setAreaInput] = useState(String(defaultProject.builtUpAreaSqFt));
  const [rateInput, setRateInput] = useState('');
  const budget = useMemo(() => getPlanningBudget(areaInput, rateInput), [areaInput, rateInput]);
  const { estimate, isExample, validArea, validRate } = budget;
  const allowances = estimate ? estimate.projectTotal - estimate.totalBeforeModifiers : 0;
  const guide = <Stages budget={budget} />;
  const GuideArrow = inWorkspace ? ArrowUp : ArrowDown;

  return (
    <div className={inWorkspace ? 'home-planning-tools home-planning-tools-workspace' : 'home-planning-tools'}>
      {inWorkspace && guide}
      <section id="estimator" className="home-estimator" aria-labelledby="estimator-heading">
        <div className="home-container home-estimator-layout">
          <div className="home-estimator-intro">
            <p className="home-eyebrow">Quick estimator</p>
            <h2 id="estimator-heading">Set your <em>build budget.</em></h2>
            <p>Enter your built-up area and an all-in rate to update the allowance for each of the 13 stages.</p>
            <a className="home-text-link home-estimator-jump" href="#stages"><GuideArrow size={17} aria-hidden="true" /> See the stage allowances</a>
          </div>
          <div className="home-calculator">
            <div className="home-calc-inputs">
              <p className="home-calc-title"><Calculator size={19} aria-hidden="true" /> Project inputs</p>
              <div className="home-calc-fields">
                <div>
                  <label htmlFor={prefix + '-area'}>Built-up area<span className="sr-only"> in square feet</span></label>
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
                    <span aria-hidden="true">sq ft</span>
                  </div>
                  {!validArea && <p id={prefix + '-area-error'} className="home-calc-error">Enter a whole number from 200 to 20,000 sq ft.</p>}
                </div>
                <div>
                  <label htmlFor={prefix + '-rate'}>Quoted rate <span className="sr-only">in rupees per square foot </span>(optional)</label>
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
                    <span aria-hidden="true">₹ / sq ft</span>
                  </div>
                  {validRate
                    ? <p id={prefix + '-rate-hint'} className="home-calc-hint">Blank uses the {rateFormat.format(exampleRate)}/sq ft example rate.</p>
                    : <p id={prefix + '-rate-error'} className="home-calc-error">Enter a valid rate of at least ₹0.01 per sq ft.</p>}
                </div>
              </div>
              <Link className="home-text-link home-calc-link" href={inWorkspace ? '/projects/new' : '/signup'}>
                Create a detailed estimate <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="home-calc-results">
              <div aria-live="polite" aria-atomic="true" className="home-calc-total">
                <p>{isExample ? 'Illustrative construction budget' : 'Quote-based construction budget'}</p>
                <strong>{estimate ? currency.format(estimate.projectTotal) : '—'}</strong>
                {estimate && <span>{rateFormat.format(budget.rate)} / sq ft</span>}
              </div>
              {estimate && (
                <div className="home-calc-breakdown">
                  <div aria-hidden="true" className="home-calc-chart">
                    {budget.phaseTotals.map(({ key, value }) => <span key={key} style={{ flexGrow: value }} />)}
                  </div>
                  <ul aria-label="Cost breakdown by phase and allowances">
                    {budget.phaseTotals.map(({ key, name, value }) => (
                      <li key={key}><span><i aria-hidden="true" />{name}</span><b>{currency.format(value)}</b></li>
                    ))}
                    <li className="home-calc-allowances"><span>Tax, margin &amp; contingency</span><b>{currency.format(allowances)}</b></li>
                  </ul>
                </div>
              )}
              <p className="home-calc-note">Check current local rates and scope with your contractor before setting a final budget.</p>
            </div>
          </div>
        </div>
      </section>
      {!inWorkspace && guide}
    </div>
  );
}
