import { isSavedProjectPath, type projectPath } from './project-path';

export const toolDestinations = {
  '/service-providers': 'Service Providers',
  '/suppliers': 'Materials',
  '/visualizer': 'AI Visualizer',
} as const;

export type ToolDestination = keyof typeof toolDestinations | ReturnType<typeof projectPath>;
type AuthPage = '/login' | '/signup' | '/forgot-password';

export const toolReturnCookie = 'buildspace_tool_return';
export const toolReturnCookiePath = '/auth/callback';

export function getToolDestination(value: string | null | undefined): ToolDestination | undefined {
  return value && (value === '/service-providers' || value === '/suppliers' || value === '/visualizer' || isSavedProjectPath(value)) ? value : undefined;
}

export function destinationLabel(next: ToolDestination) {
  if (next === '/suppliers') return 'materials';
  if (next === '/service-providers') return 'serviceProviders';
  if (next === '/visualizer') return 'visualizer';
  return 'savedEstimate';
}

export function getPostLoginPath(value: string | null | undefined) {
  return getToolDestination(value) ?? '/dashboard';
}

export function getAuthPageHref<T extends AuthPage>(page: T, value: string | null | undefined): T | `${T}?next=${string}` {
  const next = getToolDestination(value);
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}
