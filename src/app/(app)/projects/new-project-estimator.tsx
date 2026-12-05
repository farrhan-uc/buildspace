'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Calculator, X } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { EstimateFields } from '@/components/landing/estimate-fields';
import { currency, getPlanningBudget, rateFormat } from '@/components/landing/planning-budget';
import { estimatorLabels } from '@/components/landing/planning-labels';

type Props = {
  initialArea: string;
  initialRate: string;
  onContinue: (area: number, rate: number) => void;
  onCancel: () => void;
};

export function NewProjectEstimator({ initialArea, initialRate, onContinue, onCancel }: Props) {
  const { l, locale } = useLanguage();
  const labels = estimatorLabels[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const [areaInput, setAreaInput] = useState(initialArea);
  const [rateInput, setRateInput] = useState(initialRate);
  const { area, rate, estimate, validArea, validRate } = getPlanningBudget(areaInput, rateInput);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector('input')?.focus();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} lang={locale} className="new-project-estimator" aria-labelledby="new-estimator-title" aria-describedby="new-estimator-description"
      onCancel={(event) => { event.preventDefault(); onCancel(); }}>
      <header className="new-estimator-heading">
        <div>
          <p className="home-calc-title"><Calculator size={19} aria-hidden="true" />{labels.title}</p>
          <h2 id="new-estimator-title">{labels.heading} <em>{labels.headingAccent}</em></h2>
        </div>
        <button type="button" className="estimate-inline-action new-estimator-close" aria-label={l('Cancel', 'रद्द करें')} onClick={onCancel}><X size={20} aria-hidden="true" /></button>
      </header>
      <p id="new-estimator-description">{l('Enter the total built-up area across all floors to estimate your construction cost.', 'निर्माण लागत का अनुमान लगाने के लिए सभी मंज़िलों का कुल निर्मित क्षेत्रफल भरें।')}</p>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (estimate) onContinue(area, rate);
      }}>
        <EstimateFields {...{ areaInput, rateInput, validArea: !areaInput || validArea, validRate, setAreaInput, setRateInput }} required />
        <div aria-live="polite" aria-atomic="true" className="home-calc-total new-estimator-total">
          <p>{l('Estimated construction cost', 'अनुमानित निर्माण लागत')}</p>
          <strong>{estimate ? currency.format(estimate.projectTotal) : '—'}</strong>
          {estimate && <span>{rateFormat.format(rate)} {labels.perSquareFoot}</span>}
        </div>
        <button type="submit" className="home-button home-button-accent" disabled={!estimate}>
          {l('Continue to project details', 'प्रोजेक्ट की जानकारी भरें')}<ArrowRight size={17} aria-hidden="true" />
        </button>
      </form>
    </dialog>
  );
}
