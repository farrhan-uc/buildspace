import { z } from 'zod';
import { providerTrades } from './service-providers';
import type { User } from '@supabase/supabase-js';

export function canPublish(user: Pick<User, 'email' | 'email_confirmed_at' | 'phone' | 'phone_confirmed_at'>) {
  return Boolean((user.email && user.email_confirmed_at) || (user.phone && user.phone_confirmed_at));
}

export const kinds = ['need', 'offer', 'question', 'update'] as const;
export const categories = ['house', 'waterproofing', 'plumbing', 'electrical', 'painting', 'flooring', 'materials', 'design', 'other'] as const;
export const roles = ['contractor', 'supplier', 'provider', 'homeowner'] as const;
export const mediaBucket = 'buildspace-community';
export const mediaTypes = {
  'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'], 'image/webp': ['webp'],
  'video/mp4': ['mp4'], 'video/webm': ['webm'], 'video/quicktime': ['mov'],
  'application/pdf': ['pdf'],
} as const;
type MediaType = keyof typeof mediaTypes;

export function indianPhone(value: string) {
  const clean = value.trim().replace(/\s/g, '');
  return /^(?:\+91)?[6-9]\d{9}$/.test(clean) ? '+91' + clean.slice(-10) : undefined;
}

export function checkMedia(name: string, mime: string, bytes: number) {
  if (!Object.hasOwn(mediaTypes,mime) || !Number.isInteger(bytes) || bytes < 1) return false;
  const extensions: readonly string[] = mediaTypes[mime as MediaType];
  const size = mime.startsWith('image/') ? 5 : mime.startsWith('video/') ? 50 : 10;
  const dot = name.lastIndexOf('.');
  return dot > 0 && extensions.includes(name.slice(dot + 1).toLowerCase()) && bytes <= size * 1024 ** 2;
}

export function matchesMedia(bytes: Buffer, mime: string) {
  const head = bytes.toString('ascii',0,16);
  switch (mime) {
    case 'image/jpeg': return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case 'image/png': return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    case 'image/webp': return head.startsWith('RIFF') && head.slice(8,12)==='WEBP';
    case 'video/webm': return bytes.subarray(0,4).equals(Buffer.from([26,69,223,163]));
    case 'video/mp4':
    case 'video/quicktime': return head.slice(4,8)==='ftyp' || (mime==='video/quicktime' && ['moov','wide','mdat','free'].includes(head.slice(4,8)));
    case 'application/pdf': return head.startsWith('%PDF-');
    default: return false;
  }
}

const text = (max: number, min = 0) => z.string().trim().min(min).max(max);
const pin = z.string().regex(/^([1-9]\d{5})?$/);
const id = z.string().uuid();
const amount = z.number().int().min(0).max(2147483647).nullable();
const reference = z.object({ id });
const paths = z.string().max(160);
const post = z.object({
  kind: z.enum(kinds), category: z.enum(categories), title: text(120,5), body: text(2500,10),
  city: text(80), pin, area: z.number().int().min(1).max(10000000).nullable(), budget_min: amount, budget_max: amount,
  timeline: text(80), media: z.array(paths).max(5),
});
export const mutations = {
  profile: z.object({ name:text(100,2), role:z.enum(roles), age:z.number().int().min(18).max(120), trade:text(30), city:text(80), pin, bio:text(350), avatar:paths })
    .refine(p => p.role==='provider' ? Object.hasOwn(providerTrades,p.trade) : p.trade===''),
  post: post.refine(p=>p.budget_min===null || p.budget_max===null || p.budget_min<=p.budget_max),
  edit_post: post.extend({id}).refine(p=>p.budget_min===null || p.budget_max===null || p.budget_min<=p.budget_max),
  close:reference, delete_post:reference, delete_comment:reference, block:reference, unblock:reference,
  like:reference.extend({active:z.boolean()}),
  comment:reference.extend({body:text(1000,1)}), edit_comment:reference.extend({body:text(1000,1)}),
  interest:reference.extend({message:text(800,1),quote:amount,preferred_time:text(80),share:z.boolean()}),
  reply:reference.extend({message:text(800,1),share:z.boolean()}),
  report:reference.extend({type:z.enum(['post','comment','user']),reason:text(500,3)}),
  read_notifications:z.object({}),
};

export type CommunityProfile = {id:string; name:string; role:typeof roles[number]; trade:string|null; city:string|null; pin:string|null; bio:string|null; avatar:string|null; member_since:string};
export type CommunityMedia = {path:string;name:string;mime:string};
export type CommunityPost = {
  id:string;author_id:string; author_name:string;author_role:typeof roles[number];author_avatar:string|null;
  kind:typeof kinds[number]; category:typeof categories[number]; title:string; body:string; city:string|null; pin:string|null;
  area:number|null;budget_min:number|null;budget_max:number|null;timeline:string|null; closed:boolean;created_at:string;
  liked:boolean; likes:number; comments:number; interests:number; media:CommunityMedia[];
};
