'use client';

import { useId } from 'react';
import { useLanguage } from '@/components/language-provider';
import { estimatorLabels } from './planning-labels';
import { exampleRate, maximumArea, minimumArea, rateFormat } from './planning-budget';

type Props = {
  areaInput: string;
  rateInput: string;
  validArea: boolean;
  validRate: boolean;
  setAreaInput: (value: string) => void;
  setRateInput: (value: string) => void;
  required?: boolean;
};

export function EstimateFields({ areaInput, rateInput, validArea, validRate, setAreaInput, setRateInput, required }: Props) {
  const { locale } = useLanguage();
  const labels = estimatorLabels[locale];
  const prefix = useId();
  return (
    <div className="home-calc-fields">
      <div>
        <label htmlFor={prefix + '-area'}>{labels.area}<span className="sr-only">{labels.areaAccessibleUnit}</span></label>
        <div className="home-calc-field">
          <input
            id={prefix + '-area'}
            type="number"
            required={required}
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
  );
}
