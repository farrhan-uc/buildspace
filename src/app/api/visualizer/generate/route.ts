import { handleVisualizer } from '@/lib/visualizer-server';

export const runtime = 'nodejs';
export const maxDuration = 250;

export function POST(request: Request) {
  return handleVisualizer(request, 'generate');
}
