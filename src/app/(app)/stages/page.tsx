import type { Metadata } from 'next';
import { EstimatePreview } from '@/components/landing/estimate-preview';
import { StagesIntro } from '@/components/landing/stages-intro';
import '../../home.css';
import './workspace-stages.css';

export const metadata: Metadata = {
  title: '13 Stages | BuildSpace',
};

export default function StagesPage() {
  return (
    <div className="buildspace-home stages-workspace">
      <StagesIntro />
      <EstimatePreview inWorkspace />
    </div>
  );
}
