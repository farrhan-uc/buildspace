import { describe, expect, it } from 'vitest';
import { readTrackerFile, trackerObjectKey } from './tracker-files';

describe('tracker storage keys', () => {
  const id = 'ca34cc60-d748-4ebf-9700-9ded3f454bf2';
  it('round-trips a dated photo and receipt linked to an expense', () => {
    const photo = trackerObjectKey('Front elevation.JPG', 'webp', '2026-12-05', null, id);
    expect(readTrackerFile(photo)).toMatchObject({ date: '2026-12-05', name: 'Front-elevation.webp', expenseId: null });
    const bill = trackerObjectKey('../Steel bill.pdf', 'pdf', '2026-12-04', 'bill-123', id);
    expect(readTrackerFile(bill)).toMatchObject({ date: '2026-12-04', name: 'Steel-bill.pdf', expenseId: 'bill-123' });
  });
  it('rejects paths and unsupported extensions', () => {
    const good = trackerObjectKey('bill.pdf', 'pdf', '2026-12-05', 'expense-id', id);
    expect(readTrackerFile(`../${good}`)).toBeNull();
    expect(readTrackerFile(good.replace('.pdf', '.html'))).toBeNull();
  });
});
