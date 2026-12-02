'use client';

import { useId, useState } from 'react';
import { ArrowUpRight, Calculator, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { buildEstimate, defaultProject, type QualityTier } from '@/engine';
import { constructionPhases } from './content';

const qualityTiers: QualityTier[] = ['Economy', 'Standard', 'Premium', 'Luxury'];
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const minimumArea = 200;
const maximumArea = 20000;

export function EstimatePreview() {
  const prefix = useId();
  const [areaInput, setAreaInput] = useState(String(defaultProject.builtUpAreaSqFt));
  const [qualityTier, setQualityTier] = useState<QualityTier>(defaultProject.qualityTier);
  const area = Number(areaInput);
  const validArea = Number.isInteger(area) && area >= minimumArea && area <= maximumArea;
  const estimate = validArea ? buildEstimate({ builtUpAreaSqFt: area, qualityTier }) : null;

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
            <label htmlFor={prefix + '-finish'}>Finish level</label>
            <div className="home-calc-field">
              <select id={prefix + '-finish'} value={qualityTier} onChange={(event) => setQualityTier(event.target.value as QualityTier)}>
                {qualityTiers.map((tier) => <option key={tier}>{tier}</option>)}
              </select>
              <ChevronDown size={17} aria-hidden="true" />
            </div>
          </div>
        </div>
        <Link className="home-text-link home-calc-link" href="/signup">
          Create a detailed estimate <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="home-calc-results">
        <div aria-live="polite" aria-atomic="true" className="home-calc-total">
          <p>Estimated construction cost</p>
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
        <p className="home-calc-note">Phase costs exclude allowances. The total includes tax, contractor profit and contingency.</p>
      </div>
    </div>
  );
}
