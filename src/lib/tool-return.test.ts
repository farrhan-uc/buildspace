import { describe, expect, it } from 'vitest';
import { getAuthPageHref, getPostLoginPath, getToolDestination } from './tool-return';

describe('tool login continuation', () => {
  it.each(['/suppliers', '/service-providers', '/visualizer'])('keeps %s through sign-in and signup', (tool) => {
    expect(getAuthPageHref('/login', tool)).toBe(`/login?next=${encodeURIComponent(tool)}`);
    expect(getAuthPageHref('/signup', tool)).toBe(`/signup?next=${encodeURIComponent(tool)}`);
    expect(getPostLoginPath(tool)).toBe(tool);
  });

  it.each([null, 'https://other.example', '//other.example', '/\\other.example', '/suppliers?next=//other.example', '/settings'])('uses the normal flow for %s', (value) => {
    expect(getToolDestination(value)).toBeUndefined();
    expect(getAuthPageHref('/login', value)).toBe('/login');
    expect(getPostLoginPath(value)).toBe('/dashboard');
  });
});

describe('saved-project login continuation', () => {
  const project = '/projects/ec8e90a5-1a59-4bb4-9db8-f8dd45bb53fd';

  it('keeps the selected project through sign-in', () => {
    expect(getAuthPageHref('/login', project)).toBe(`/login?next=${encodeURIComponent(project)}`);
    expect(getPostLoginPath(project)).toBe(project);
  });

  it.each(['/projects/new', '/projects/../dashboard', project + '/edit', project + '?open=external', project + '\n'])('rejects %s', (path) => {
    expect(getToolDestination(path)).toBeUndefined();
  });
});
