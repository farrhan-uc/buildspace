'use client';

import { useEffect, useState } from 'react';
import { buildEstimate } from '@/engine';
import { EstimateEditor } from './estimate-editor';
import { useProjectStore } from '@/lib/project-store';
import type { restoreEstimate } from '@/lib/saved-estimate';

export function SavedEditor({ id, snapshot }: { id: string; snapshot: ReturnType<typeof restoreEstimate> }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { project, modifiers, overrides } = snapshot;
    useProjectStore.setState({ ...snapshot, estimate: buildEstimate(project, overrides, modifiers) });
    setReady(true);
  }, [snapshot]);
  return ready ? <EstimateEditor savedId={id} /> : <p role="status">Opening saved estimate…</p>;
}
