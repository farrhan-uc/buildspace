'use client';

import { useEffect, useState } from 'react';
import { EstimateEditor } from '@/components/estimate-editor';
import { useProjectStore } from '@/lib/project-store';

export default function NewProjectPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    useProjectStore.getState().resetDefault();
    setReady(true);
  }, []);
  return ready ? <EstimateEditor /> : <p role="status">Opening a fresh estimate…</p>;
}
