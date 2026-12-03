import { describe, expect, it } from 'vitest';
import { getProviderTrade, normalizeProviderPhone, providerSearchPattern } from './service-providers';

describe('provider directory inputs', () => {
  it('accepts known trades and rejects inherited properties', () => {
    expect(getProviderTrade('plumber')).toBe('plumber');
    expect(getProviderTrade('toString')).toBeUndefined();
    expect(getProviderTrade('')).toBeUndefined();
  });

  it('normalizes local and international contact numbers', () => {
    expect(normalizeProviderPhone('098765 43210')).toBe('+919876543210');
    expect(normalizeProviderPhone('+44 (20) 7946-0958')).toBe('+442079460958');
    expect(normalizeProviderPhone('123')).toBeUndefined();
    expect(normalizeProviderPhone('javascript:123')).toBeUndefined();
  });

  it('treats SQL pattern markers in city names as literal characters', () => {
    expect(providerSearchPattern('A_%\\B')).toBe('%A\\_\\%\\\\B%');
  });
});
