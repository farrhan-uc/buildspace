import { describe, expect, it } from 'vitest';
import { getAuthPageHref, getPostLoginPath, getToolDestination } from './tool-return';

describe('login continuation for the two tools', () => {
  it.each(['/suppliers', '/service-providers'])('keeps %s through sign-in and signup', (tool) => {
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
