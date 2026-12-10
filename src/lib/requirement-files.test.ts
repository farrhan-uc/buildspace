import { describe, expect, it } from 'vitest';
import { isRequirementPdf, isRequirementSlot, requirementFileLimit } from './requirement-files';
describe('requirements attachment allowlist', () => {
  it('allocates only three photo slots and one PDF', () => {
    expect(['photo-1.webp','photo-2.webp','photo-3.webp','document.pdf'].every(isRequirementSlot)).toBe(true);
    expect(['image.svg','photo-4.webp','a.pdf',''].some(isRequirementSlot)).toBe(false);
    expect(requirementFileLimit).toBeLessThan(4 * 1024 * 1024);
  });
  it('recognizes PDF header bytes but not ordinary text', () => {
    expect(isRequirementPdf(new TextEncoder().encode('%PDF-1.7\n'))).toBe(true);
    expect(isRequirementPdf(new TextEncoder().encode('plain text'))).toBe(false);
  });
});
