export const trackerBucket = 'buildspace-project-files';
export const trackerFileLimit = 3 * 1024 * 1024;
export const trackerImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
export const trackerReceiptTypes = [...trackerImageTypes, 'application/pdf'];
export const trackerStageFileLimit = 80;

export type TrackerFile = { key: string; date: string; name: string; expenseId: string | null };
const idPattern = '[a-zA-Z0-9-]{1,40}';
const trackerKey = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})__(${idPattern}|_)__([a-f0-9-]{36})__([A-Za-z0-9_-]{1,90}\\.(?:jpg|png|webp|pdf))$`);

export function readTrackerFile(key: string): TrackerFile | null {
  const match = trackerKey.exec(key);
  return match ? { key, date: match[1], name: match[4], expenseId: match[2] === '_' ? null : match[2] } : null;
}

export function trackerObjectKey(original: string, extension: string, date: string, expenseId: string | null, id: string) {
  const name = original.replace(/\.[^.]*$/, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
  return `${date}__${expenseId ?? '_'}__${id}__${name || (expenseId ? 'receipt' : 'site-photo')}.${extension}`;
}
