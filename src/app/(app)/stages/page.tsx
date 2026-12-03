import type { Metadata } from 'next';
import { EstimatePreview } from '@/components/landing/estimate-preview';
import '../../home.css';

export const metadata: Metadata = {
  title: '13 Stages | BuildSpace',
};

export default function StagesPage() {
  return (
    <div className="buildspace-home buildspace-workspace-guide">
      <h1 className="sr-only">13 construction stages</h1>
      <EstimatePreview inWorkspace />
    </div>
  );
}
