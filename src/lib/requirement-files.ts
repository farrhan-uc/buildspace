export const requirementBucket = 'requirements-private';
export const requirementFileLimit = 3 * 1024 * 1024;
export const requirementSlots = ['photo-1.webp','photo-2.webp','photo-3.webp','document.pdf'] as const;
export type RequirementSlot = typeof requirementSlots[number];
export function isRequirementSlot(value: unknown): value is RequirementSlot {
  return typeof value === 'string' && (requirementSlots as readonly string[]).includes(value);
}
export function isRequirementPdf(value: Uint8Array) {
  return value.length > 8 && [37,80,68,70,45].every((byte, index) => value[index] === byte);
}
