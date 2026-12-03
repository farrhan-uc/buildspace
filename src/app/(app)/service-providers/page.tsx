import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight, HardHat, MapPin, Pencil, Phone, Plus, Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getProviderTrade, isProviderId, providerSearchPattern, providerTrades, type ServiceProvider } from '@/lib/service-providers';
import { getAuthPageHref } from '@/lib/tool-return';
import { ProviderForm, ProviderVisibility } from './provider-form';
import './providers.css';

export const metadata: Metadata = { title: 'Service Providers | BuildSpace' };

const fields = 'id, owner_id, name, trade, city, phone, description, is_listed';
const pageSize = 12;
const directoryPath = '/service-providers';
type SearchParams = Record<string, string | string[] | undefined>;

function parameter(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : '';
}

function directoryHref(params: Record<string, string | number | undefined> = {}, hash?: string) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, String(value));
  }
  return { pathname: directoryPath, query: Object.fromEntries(query), hash };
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
  const providers = (directory.data ?? []) as ServiceProvider[];
  const providerCount = directory.count ?? 0;
  const editProvider = editing?.data as ServiceProvider | null | undefined;
  const nextParams = { view: mine ? 'mine' : undefined, trade, city };
  const filterAnchor = '#provider-results';

  return (
    <div className="providers-page">
      <section className="providers-hero" aria-labelledby="providers-heading">
        <div className="providers-hero-content">
          <div className="providers-hero-icon"><HardHat size={27} aria-hidden="true" /></div>
          <div>
            <h1 id="providers-heading">Service Providers</h1>
            <p>Find contractors, plumbers, electricians, painters and other building trades in your area.</p>
          </div>
        </div>
        {!directory.error && (
          <Link className="provider-button provider-button-primary" href={editProvider ? directoryHref({ view: 'mine' }, '#list-service') : '#list-service'}>
            <Plus size={17} aria-hidden="true" /> List a service
          </Link>
        )}
      </section>

      <div className="providers-layout">
        <section id="provider-results" className="providers-results" aria-labelledby="providers-results-heading">
          <nav className="provider-view-nav" aria-label="Provider views">
            <Link aria-current={!mine ? 'page' : undefined} href={directoryPath}>Directory</Link>
            <Link aria-current={mine ? 'page' : undefined} href={directoryHref({ view: 'mine' })}>My listings</Link>
          </nav>
          <h2 className="sr-only" id="providers-results-heading">{mine ? 'My listings' : 'Browse the directory'}</h2>

          <form action={directoryPath} method="get" className="provider-filters">
            {mine && <input name="view" value="mine" type="hidden" />}
            <label>Trade
              <select name="trade" defaultValue={trade ?? ''}>
                <option value="">All trades</option>
                {Object.entries(providerTrades).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>City or service area
              <input name="city" defaultValue={city} placeholder="e.g. Kota" maxLength={80} />
            </label>
            <button type="submit" className="provider-button"><Search size={16} aria-hidden="true" /> Filter</button>
            {(trade || city) && <Link className="provider-filter-reset" href={directoryHref({ view: mine ? 'mine' : undefined })}>Clear filters</Link>}
          </form>

          {directory.error ? (
            <p className="provider-empty" role="status">The directory is temporarily unavailable. Please try again later.</p>
          ) : providers.length === 0 ? (
            <div className="provider-empty">
              <HardHat size={26} aria-hidden="true" />
              <h3>{trade || city ? 'No matching providers' : mine ? 'You have no listings yet' : 'No providers have been listed yet'}</h3>
              <p>{trade || city ? 'Try another trade or service area.' : 'Add a service to help people find a local trade.'}</p>
              {!trade && !city && <a className="provider-button" href="#list-service">List a service <ArrowUpRight size={16} aria-hidden="true" /></a>}
            </div>
          ) : (
            <>
              <p className="provider-count">{providerCount} {providerCount === 1 ? 'listing' : 'listings'}</p>
              <div className="providers-grid">
                {providers.map((provider) => (
                  <article className="provider-card" key={provider.id}>
                    <div className="provider-card-meta">
                      <span className="provider-trade">{providerTrades[provider.trade]}</span>
                      {!provider.is_listed && <span className="provider-hidden">Hidden</span>}
                    </div>
                    <h3>{provider.name}</h3>
                    <p className="provider-location"><MapPin size={15} aria-hidden="true" />{provider.city}</p>
                    {provider.description && <p className="provider-description">{provider.description}</p>}
                    <div className="provider-card-actions">
                      {mine ? (
                        <>
                          <Link className="provider-button" href={directoryHref({ ...nextParams, page, edit: provider.id }, '#list-service')}>
                            <Pencil size={15} aria-hidden="true" /> Edit
                          </Link>
                          <ProviderVisibility id={provider.id} listed={provider.is_listed} />
                        </>
                      ) : (
                        <>
                          <a className="provider-button" href={`tel:${provider.phone}`} aria-label={`Call ${provider.name}`}><Phone size={15} aria-hidden="true" /> Call</a>
                          <a className="provider-button" href={`https://wa.me/${provider.phone.slice(1)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${provider.name}`}>
                            WhatsApp <ArrowUpRight size={15} aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!directory.error && (page > 1 || offset + pageSize < providerCount) && (
            <nav className="provider-pagination" aria-label="Directory pages">
              {page > 1 && <Link className="provider-button" href={directoryHref({ ...nextParams, page: page - 1 }, filterAnchor)}><ArrowLeft size={16} aria-hidden="true" /> Previous</Link>}
              <span>Page {page}</span>
              {offset + pageSize < providerCount && <Link className="provider-button" href={directoryHref({ ...nextParams, page: page + 1 }, filterAnchor)}>Next <ArrowRight size={16} aria-hidden="true" /></Link>}
            </nav>
          )}
        </section>

        {!directory.error && (
          <section id="list-service" className="provider-listing-panel" aria-labelledby="provider-form-heading">
            <h2 id="provider-form-heading">{editProvider ? 'Edit listing' : 'List a service'}</h2>
            <p>Share the trade, service area and business contact so signed-in members can reach the provider.</p>
            {edit && !editProvider && <p className="provider-error" role="status">That listing is unavailable. You can add a new listing below.</p>}
            <ProviderForm key={editProvider?.id ?? 'new'} provider={editProvider ?? undefined} />
          </section>
        )}
      </div>
    </div>
  );
}
