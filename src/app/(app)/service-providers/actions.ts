'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { providerIssueCode, type ProviderMessage } from '@/lib/provider-language';
import { createClient } from '@/lib/supabase/server';
import { getProviderTrade, isProviderId, normalizeProviderPhone } from '@/lib/service-providers';

export type ProviderActionResult = { ok: boolean; code: ProviderMessage };

const providerFields = z.object({
  name: z.string().trim().min(2, 'nameShort').max(100, 'nameLong'),
  trade: z.string().refine(getProviderTrade, 'trade'),
  city: z.string().trim().min(2, 'cityShort').max(80, 'cityLong'),
  phone: z.string().transform((value) => normalizeProviderPhone(value)).pipe(z.string({ required_error: 'phone' })),
  description: z.string().trim().max(400, 'description'),
});

export async function saveProvider(formData: FormData): Promise<ProviderActionResult> {
  const id = formData.get('id');
  if (id !== null && (typeof id !== 'string' || !isProviderId(id))) return { ok: false, code: 'notFound' };
  if (formData.get('contactConsent') !== 'on') return { ok: false, code: 'consent' };

  const listing = providerFields.safeParse({
    name: formData.get('name'),
    trade: formData.get('trade'),
    city: formData.get('city'),
    phone: formData.get('phone'),
    description: formData.get('description'),
  });
  if (!listing.success) return { ok: false, code: providerIssueCode(listing.error.issues[0]?.message) };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'signInSave' };

  const table = supabase.from('service_providers');
  const query = typeof id === 'string'
    ? table.update(listing.data).eq('id', id).eq('owner_id', user.id)
    : table.insert(listing.data);
  const { data, error } = await query.select('id').maybeSingle();
  if (error || !data) return { ok: false, code: 'saveFailed' };

  revalidatePath('/service-providers');
  return { ok: true, code: id ? 'updated' : 'publishedToDirectory' };
}

export async function setProviderVisibility(id: string, isListed: boolean): Promise<ProviderActionResult> {
  if (!isProviderId(id) || typeof isListed !== 'boolean') return { ok: false, code: 'notFound' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: 'signInUpdate' };

  const { data, error } = await supabase.from('service_providers')
    .update({ is_listed: isListed })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id')
    .maybeSingle();
  if (error || !data) return { ok: false, code: 'updateFailed' };

  revalidatePath('/service-providers');
  return { ok: true, code: isListed ? 'published' : 'hidden' };
}
