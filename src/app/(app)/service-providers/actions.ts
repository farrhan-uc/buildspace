'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getProviderTrade, isProviderId, normalizeProviderPhone } from '@/lib/service-providers';

export type ProviderActionResult = { ok: boolean; message: string };

const providerFields = z.object({
  name: z.string().trim().min(2, 'Enter a name of at least two characters.').max(100, 'Keep the name within 100 characters.'),
  trade: z.string().refine(getProviderTrade, 'Choose a trade.'),
  city: z.string().trim().min(2, 'Enter a city or service area.').max(80, 'Keep the city or service area within 80 characters.'),
  phone: z.string().transform((value) => normalizeProviderPhone(value)).pipe(z.string({ required_error: 'Enter a valid contact number, including the country code if outside India.' })),
  description: z.string().trim().max(400, 'Keep the description within 400 characters.'),
});

export async function saveProvider(formData: FormData): Promise<ProviderActionResult> {
  const id = formData.get('id');
  if (id !== null && (typeof id !== 'string' || !isProviderId(id))) return { ok: false, message: 'This listing could not be found.' };
  if (formData.get('contactConsent') !== 'on') return { ok: false, message: 'Confirm you have permission to share this business number.' };

  const listing = providerFields.safeParse({
    name: formData.get('name'),
    trade: formData.get('trade'),
    city: formData.get('city'),
    phone: formData.get('phone'),
    description: formData.get('description'),
  });
  if (!listing.success) return { ok: false, message: listing.error.issues[0]?.message ?? 'Check your listing details.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sign in again to save this listing.' };

  const table = supabase.from('service_providers');
  const query = typeof id === 'string'
    ? table.update(listing.data).eq('id', id).eq('owner_id', user.id)
    : table.insert(listing.data);
  const { data, error } = await query.select('id').maybeSingle();
  if (error || !data) return { ok: false, message: 'The listing could not be saved. Check your connection and try again.' };

  revalidatePath('/service-providers');
  return { ok: true, message: id ? 'Listing updated.' : 'Listing published to the directory.' };
}

export async function setProviderVisibility(id: string, isListed: boolean): Promise<ProviderActionResult> {
  if (!isProviderId(id) || typeof isListed !== 'boolean') return { ok: false, message: 'This listing could not be found.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sign in again to update this listing.' };

  const { data, error } = await supabase.from('service_providers')
    .update({ is_listed: isListed })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id')
    .maybeSingle();
  if (error || !data) return { ok: false, message: 'The listing could not be updated. Try again.' };

  revalidatePath('/service-providers');
  return { ok: true, message: isListed ? 'Listing published.' : 'Listing hidden.' };
}
