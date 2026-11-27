import { SavedEditor } from '@/components/saved-editor';
import { loadEstimate } from '@/lib/load-estimate';

export default async function SavedProjectPage({ params }: { params: { id: string } }) {
  const snapshot = await loadEstimate(params.id);
  return <SavedEditor key={params.id} id={params.id} snapshot={snapshot} />;
}
