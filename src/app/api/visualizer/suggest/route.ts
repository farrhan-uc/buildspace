import { handleVisualizer } from '@/lib/visualizer-server';

export const runtime = 'nodejs';
export const maxDuration = 60;

export function POST(request: Request) {
  return handleVisualizer(request, 'suggest');
}
