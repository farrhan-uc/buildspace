import { describe, expect, it } from 'vitest';
import { supplierCategories, supplierPageSize } from './suppliers';

describe('supplier directory options', () => {
  it('offers 19 distinct material categories plus the all-materials filter', () => {
    const categories = supplierCategories.filter(({ key }) => key !== 'all');
    expect(categories).toHaveLength(19);
    expect(new Set(categories.map(({ key }) => key)).size).toBe(19);
    expect(categories.map(({ key }) => key)).toEqual(expect.arrayContaining([
      'cement', 'steel', 'sand', 'aggregate', 'tiles', 'sanitary', 'hardware',
    ]));
  });

  it('uses a bounded page size for directory queries', () => {
    expect(supplierPageSize).toBeGreaterThan(0);
    expect(supplierPageSize).toBeLessThanOrEqual(50);
  });
});
