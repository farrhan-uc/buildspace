import { ProjectEditor } from '../project-editor';
import '../../../home.css';
import '../estimate-workspace.css';

export default function NewProjectPage({ searchParams }: { searchParams: { area?: string | string[]; rate?: string | string[] } }) {
  const { area, rate } = searchParams;
  const estimateInput = (value: string | string[] | undefined) => typeof value === 'string' && value.length <= 24 && Number.isFinite(Number(value)) ? value : '';
  const initialEstimate = { area: estimateInput(area), rate: estimateInput(rate) };
  return <ProjectEditor key={JSON.stringify(initialEstimate)} initialEstimate={initialEstimate} />;
}
