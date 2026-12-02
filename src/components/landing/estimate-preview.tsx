'use client';

import { useId, useState } from 'react';
import { ArrowUpRight, Calculator } from 'lucide-react';
import Link from 'next/link';
import { buildEstimate, defaultProject } from '@/engine';
import { constructionPhases } from './content';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const minimumArea = 200;
const maximumArea = 20000;

export function EstimatePreview() {
  const prefix = useId();
  const [areaInput, setAreaInput] = useState(String(defaultProject.builtUpAreaSqFt));
  const [rateInput, setRateInput] = useState('');
  const area = Number(areaInput);
  const quotedRate = rateInput === '' ? undefined : Number(rateInput);
  const validArea = Number.isInteger(area) && area >= minimumArea && area <= maximumArea;
  const validRate = quotedRate === undefined || (quotedRate >= 0.01 && Number.isSafeInteger(Math.round(quotedRate * maximumArea)));
  const estimate = validArea && validRate ? buildEstimate({ builtUpAreaSqFt: area, targetRatePerSqFt: quotedRate }) : null;

  const costsByPhase = constructionPhases.map((phase) => ({
    name: phase.name,
    value: estimate?.stages.reduce(
      (sum, stage) => sum + (phase.stages.some(({ key }) => key === stage.stageKey) ? stage.subtotal : 0),
      0,
    ) ?? 0,
  }));

  return (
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
                aria-describedby={!validArea ? prefix + '-error' : undefined}
              />
              <span aria-hidden="true">sq ft</span>
            </div>
            {!validArea && <p id={prefix + '-error'} className="home-calc-error">Enter a whole number from 200 to 20,000 sq ft.</p>}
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
                onChange={(event) => setRateInput(event.target.value)}
                aria-invalid={!validRate}
                aria-describedby={!validRate ? prefix + '-rate-error' : undefined}
              />
              <span aria-hidden="true">₹ / sq ft</span>
            </div>
            {!validRate && <p id={prefix + '-rate-error'} className="home-calc-error">Enter a valid rate of at least ₹0.01 per sq ft.</p>}
          </div>
        </div>
        <Link className="home-text-link home-calc-link" href="/signup">
          Create a detailed estimate <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="home-calc-results">
        <div aria-live="polite" aria-atomic="true" className="home-calc-total">
          <p>{quotedRate === undefined ? 'Estimated construction cost' : 'Quote-based construction budget'}</p>
          <strong>{estimate ? currency.format(estimate.projectTotal) : '—'}</strong>
          {estimate && <span>About {currency.format(estimate.perSqFt)} / sq ft</span>}
        </div>
        {estimate && (
          <div className="home-calc-breakdown">
            <div aria-hidden="true" className="home-calc-chart">
              {costsByPhase.map(({ name, value }) => (
                <span key={name} style={{ flexGrow: value }} />
              ))}
            </div>
            <ul aria-label="Cost breakdown before allowances">
              {costsByPhase.map(({ name, value }) => (
                <li key={name}><span><i aria-hidden="true" />{name}</span><b>{currency.format(value)}</b></li>
              ))}
            </ul>
          </div>
        )}
        <p className="home-calc-note">
          {quotedRate === undefined
            ? 'Phase costs exclude allowances. The total includes tax, contractor profit and contingency.'
            : 'Phase costs exclude allowances. Use a quoted rate that includes tax, contractor profit and contingency.'}
        </p>
      </div>
    </div>
  );
}
