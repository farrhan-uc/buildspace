import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProviderTrade, isProviderId, providerSearchPattern } from '@/lib/service-providers';
import { getAuthPageHref } from '@/lib/tool-return';
import { ProviderDirectory, type ProviderListing } from './directory-view';
import './providers.css';

export const metadata: Metadata = { title: 'Service Providers | BuildSpace' };

const fields = 'id, name, trade, city, phone, description, is_listed';
const pageSize = 12;
const directoryPath = '/service-providers';
type SearchParams = Record<string, string | string[] | undefined>;

function parameter(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : '';
}

export default async function ServiceProvidersPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(getAuthPageHref('/login', directoryPath));

  const mine = parameter(searchParams.view) === 'mine';
  const trade = getProviderTrade(parameter(searchParams.trade));
  const city = parameter(searchParams.city).trim().slice(0, 80);
  const pageParam = parameter(searchParams.page);
  const page = /^\d{1,6}$/.test(pageParam) ? Math.max(1, Number(pageParam)) : 1;
  const offset = (page - 1) * pageSize;
  const edit = parameter(searchParams.edit);

  let query = supabase.from('service_providers').select(fields, { count: 'exact' });
  query = mine ? query.eq('owner_id', user.id) : query.eq('is_listed', true);
  if (trade) query = query.eq('trade', trade);
  if (city) query = query.ilike('city', providerSearchPattern(city));

  const results = query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize - 1);
  const ownProvider = isProviderId(edit)
    ? supabase.from('service_providers').select(fields).eq('id', edit).eq('owner_id', user.id).maybeSingle()
    : null;
  const [directory, editing] = await Promise.all([results, ownProvider]);
  const providers = (directory.data ?? []) as ProviderListing[];
  const providerCount = directory.count ?? 0;
  const editProvider = editing?.data as ProviderListing | null | undefined;

  return <ProviderDirectory mine={mine} trade={trade} city={city} page={page} offset={offset} pageSize={pageSize} requestedEdit={Boolean(edit)} providers={providers} providerCount={providerCount} editProvider={editProvider ?? undefined} unavailable={Boolean(directory.error)} />;
}
