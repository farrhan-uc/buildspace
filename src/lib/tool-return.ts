export const toolDestinations = {
  '/service-providers': 'Service Providers',
  '/suppliers': 'Materials',
} as const;

export type ToolDestination = keyof typeof toolDestinations;
type AuthPage = '/login' | '/signup' | '/forgot-password';

export const toolReturnCookie = 'buildspace_tool_return';
export const toolReturnCookiePath = '/auth/callback';

export function getToolDestination(value: string | null | undefined): ToolDestination | undefined {
  return value === '/service-providers' || value === '/suppliers' ? value : undefined;
}

export function getPostLoginPath(value: string | null | undefined) {
  return getToolDestination(value) ?? '/dashboard';
}

export function getAuthPageHref<T extends AuthPage>(page: T, value: string | null | undefined): T | `${T}?next=${string}` {
  const next = getToolDestination(value);
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}
