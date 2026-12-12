import { isSavedProjectPath, type projectPath } from './project-path';

export const toolDestinations = {
  '/service-providers': 'Service Providers',
  '/suppliers': 'Materials',
  '/visualizer': 'AI Visualizer',
  '/feed': 'Community',
  '/profile': 'Builder profile',
} as const;

export type ToolDestination = keyof typeof toolDestinations | ReturnType<typeof projectPath> | `/feed/${string}` | `/profile/${string}`;
type AuthPage = '/login' | '/signup' | '/forgot-password';

export const toolReturnCookie = 'buildspace_tool_return';
export const toolReturnCookiePath = '/auth/callback';

export function getToolDestination(value: string | null | undefined): ToolDestination | undefined {
  if (!value) return undefined;
  if (Object.hasOwn(toolDestinations,value) || isSavedProjectPath(value) || /^\/(feed|profile)\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)) return value as ToolDestination;
}

export function destinationLabel(next: ToolDestination) {
  if (next === '/suppliers') return 'materials';
  if (next === '/service-providers') return 'serviceProviders';
  if (next === '/visualizer') return 'visualizer';
  if (next === '/feed' || next.startsWith('/feed/')) return 'community';
  if (next === '/profile' || next.startsWith('/profile/')) return 'builderProfile';
  return 'savedEstimate';
}

export function getPostLoginPath(value: string | null | undefined) {
  return getToolDestination(value) ?? '/dashboard';
}

export function getAuthPageHref<T extends AuthPage>(page: T, value: string | null | undefined): T | `${T}?next=${string}` {
  const next = getToolDestination(value);
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}
