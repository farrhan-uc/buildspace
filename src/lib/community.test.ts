import { describe, expect, it } from 'vitest';
import { canPublish, checkMedia, indianPhone, matchesMedia, mutations } from './community';

const id = '00000000-0000-4000-8000-000000000001';
const post = {
  kind: 'need', category: 'house', title: 'Contractor in Kota', body: 'A contractor for a new home',
  city: 'Kota', pin: '324005', area: 1250, budget_min: 5000, budget_max: 10000, timeline: '', media: [],
};
const profile = { name: 'Test User', role: 'homeowner', age: 18, trade: '', city: '', pin: '', bio: '', avatar: '' };

describe('community validation', () => {
  it('allows publishing with a confirmed email or phone only', () => {
    const confirmed = '2026-01-01T00:00:00Z';
    expect(canPublish({email:'test@example.org'})).toBe(false);
    expect(canPublish({email:'test@example.org',email_confirmed_at:confirmed})).toBe(true);
    expect(canPublish({phone:'+919876543210',phone_confirmed_at:confirmed})).toBe(true);
    expect(canPublish({email_confirmed_at:confirmed})).toBe(false);
  });
  it('normalizes Indian phone numbers and rejects foreign or malformed inputs', () => {
    expect(indianPhone('9876543210')).toBe('+919876543210');
    expect(indianPhone('+91 98765 43210')).toBe('+919876543210');
    for (const input of ['1234567890', '+44 9876543210', '987654321', '987654321x']) {
      expect(indianPhone(input)).toBeUndefined();
    }
  });

  it('validates structured fields and enforces the age and media count limits', () => {
    expect(mutations.post.safeParse(post).success).toBe(true);
    expect(mutations.post.safeParse({ ...post, budget_max: 4000 }).success).toBe(false);
    expect(mutations.post.safeParse({ ...post, media: Array(6).fill('file') }).success).toBe(false);
    expect(mutations.post.safeParse({ ...post, pin: '000001' }).success).toBe(false);
    expect(mutations.profile.safeParse(profile).success).toBe(true);
    expect(mutations.profile.safeParse({ ...profile, age: 17 }).success).toBe(false);
    expect(mutations.profile.safeParse({ ...profile, role: 'provider', trade: 'unknown' }).success).toBe(false);
  });

  it('requires explicit boolean consent and strips client-supplied identity fields', () => {
    const interest = { id, message: 'Can start tomorrow', quote: null, preferred_time: '', share: false };
    expect(mutations.interest.parse({ ...interest, sender_id: id })).toEqual(interest);
    expect(mutations.interest.safeParse({ ...interest, share: 'true' }).success).toBe(false);
    expect(mutations.reply.safeParse({ id, message: ' ', share: true }).success).toBe(false);
  });
});

describe('community file checks', () => {
  it.each([
    ['site.JPG', 'image/jpeg', 5],
    ['proposal.pdf', 'application/pdf', 10],
    ['walkthrough.mov', 'video/quicktime', 50],
  ])('enforces the size boundary for %s', (name, mime, mb) => {
    const limit = mb * 1024 ** 2;
    expect(checkMedia(name, mime, limit)).toBe(true);
    expect(checkMedia(name, mime, limit + 1)).toBe(false);
  });

  it('rejects spoofed extensions or file headers', () => {
    expect(checkMedia('photo.pdf', 'image/png', 10)).toBe(false);
    expect(checkMedia('pdf', 'application/pdf', 10)).toBe(false);
    expect(checkMedia('photo.svg', 'image/svg+xml', 10)).toBe(false);
    expect(matchesMedia(Buffer.from('%PDF-1.7'), 'application/pdf')).toBe(true);
    expect(matchesMedia(Buffer.from('%PDF-1.7'), 'image/jpeg')).toBe(false);
    expect(matchesMedia(Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg')).toBe(true);
  });
});
