import type { Metadata } from 'next';
import { EstimatePreview } from '@/components/landing/estimate-preview';
import '../../home.css';

export const metadata: Metadata = {
  title: '13 Stages | BuildSpace',
};

export default function StagesPage() {
  return (
    <div className="buildspace-home">
      <EstimatePreview inWorkspace />
    </div>
  );
}
