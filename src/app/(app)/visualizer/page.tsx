import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { getAuthPageHref } from '@/lib/tool-return';
import { VisualizerWorkspace } from './visualizer-workspace';
import '../../home.css';
import './visualizer.css';

export const metadata: Metadata = {
  title: 'AI Visualizer | BuildSpace',
  description: 'Turn a site photo, floor plan, 3D render or video frame into a photorealistic building visualization.',
};

export default async function VisualizerPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(getAuthPageHref('/login', '/visualizer'));

  return <VisualizerWorkspace key={user.id} historyScope={user.id} />;
}
