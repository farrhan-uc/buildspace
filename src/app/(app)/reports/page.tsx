import { EstimateReport } from '@/components/estimate-report';
import { loadEstimate } from '@/lib/load-estimate';

export default async function ReportsPage({ searchParams }: { searchParams: { project?: string } }) {
  const snapshot = searchParams.project ? await loadEstimate(searchParams.project) : undefined;
  return <EstimateReport snapshot={snapshot} />;
}
