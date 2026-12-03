'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, HardHat, MapPin, Pencil, Phone, Plus, Search } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { providerTrades, type ProviderTrade, type ServiceProvider } from '@/lib/service-providers';
import { hindiProviderTrades } from '@/lib/provider-language';
import { ProviderForm, ProviderVisibility } from './provider-form';

export type ProviderListing = Omit<ServiceProvider, 'owner_id'>;

type DirectoryProps = {
  mine: boolean;
  trade?: ProviderTrade;
  city: string;
  page: number;
  offset: number;
  pageSize: number;
  requestedEdit: boolean;
  providers: ProviderListing[];
  providerCount: number;
  editProvider?: ProviderListing;
  unavailable: boolean;
};

const directoryPath = '/service-providers';

function directoryHref(params: Record<string, string | number | undefined> = {}, hash?: string) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, String(value));
  }
  return { pathname: directoryPath, query: Object.fromEntries(query), hash };
}

export function ProviderDirectory({
  mine, trade, city, page, offset, pageSize, requestedEdit, providers, providerCount, editProvider, unavailable,
}: DirectoryProps) {
  const { l, t, locale } = useLanguage();
  const tradeLabels = locale === 'hi' ? hindiProviderTrades : providerTrades;
  const nextParams = { view: mine ? 'mine' : undefined, trade, city };
  const filterAnchor = '#provider-results';

  return (
    <div className="providers-page">
      <section className="providers-hero" aria-labelledby="providers-heading">
        <div className="providers-hero-content">
          <div className="providers-hero-icon"><HardHat size={27} aria-hidden="true" /></div>
          <div>
            <h1 id="providers-heading">{t('serviceProviders')}</h1>
            <p>{l("Find contractors, plumbers, electricians, painters and other building trades in your area.", "अपने इलाके के ठेकेदार, प्लंबर, इलेक्ट्रीशियन, पेंटर और दूसरे निर्माण कारीगर खोजें।")}</p>
          </div>
        </div>
        {!unavailable && (
          <Link className="provider-button provider-button-primary" href={editProvider ? directoryHref({ view: 'mine' }, '#list-service') : '#list-service'}>
            <Plus size={17} aria-hidden="true" /> {l("List a service", "सेवा की लिस्टिंग जोड़ें")}
          </Link>
        )}
      </section>

      <div className="providers-layout">
        <section id="provider-results" className="providers-results" aria-labelledby="providers-results-heading">
          <nav className="provider-view-nav" aria-label={l("Provider views", "सेवा प्रदाताओं की सूची के विकल्प")}>
            <Link aria-current={!mine ? 'page' : undefined} href={directoryPath}>{l("Directory", "डायरेक्टरी")}</Link>
            <Link aria-current={mine ? 'page' : undefined} href={directoryHref({ view: 'mine' })}>{l("My listings", "मेरी लिस्टिंग")}</Link>
          </nav>
          <h2 className="sr-only" id="providers-results-heading">{mine ? l("My listings", "मेरी लिस्टिंग") : l("Browse the directory", "डायरेक्टरी देखें")}</h2>

          <form action={directoryPath} method="get" className="provider-filters">
            {mine && <input name="view" value="mine" type="hidden" />}
            <label>{l("Trade", "सेवा की श्रेणी")}
              <select name="trade" defaultValue={trade ?? ''}>
                <option value="">{l("All trades", "सभी श्रेणियाँ")}</option>
                {Object.entries(tradeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>{l("City or service area", "शहर या सेवा का क्षेत्र")}
              <input name="city" defaultValue={city} placeholder={l("e.g. Kota", "जैसे, कोटा")} maxLength={80} />
            </label>
            <button type="submit" className="provider-button"><Search size={16} aria-hidden="true" /> {l("Filter", "फ़िल्टर लगाएँ")}</button>
            {(trade || city) && <Link className="provider-filter-reset" href={directoryHref({ view: mine ? 'mine' : undefined })}>{l("Clear filters", "फ़िल्टर हटाएँ")}</Link>}
          </form>

          {unavailable ? (
            <p className="provider-empty" role="status">{l("The directory is temporarily unavailable. Please try again later.", "डायरेक्टरी अभी उपलब्ध नहीं है। थोड़ी देर बाद फिर कोशिश करें।")}</p>
          ) : providers.length === 0 ? (
            <div className="provider-empty">
              <HardHat size={26} aria-hidden="true" />
              <h3>{trade || city ? l("No matching providers", "कोई मिलता-जुलता सेवा प्रदाता नहीं मिला") : mine ? l("You have no listings yet", "आपकी कोई लिस्टिंग नहीं है") : l("No providers have been listed yet", "अभी कोई सेवा प्रदाता सूची में नहीं है")}</h3>
              <p>{trade || city ? l("Try another trade or service area.", "दूसरी श्रेणी या सेवा का क्षेत्र चुनें।") : l("Add a service to help people find a local trade.", "सेवा जोड़ें ताकि लोग स्थानीय कारीगर ढूँढ सकें।")}</p>
              {!trade && !city && <a className="provider-button" href="#list-service">{l("List a service", "सेवा की लिस्टिंग जोड़ें")} <ArrowUpRight size={16} aria-hidden="true" /></a>}
            </div>
          ) : (
            <>
              <p className="provider-count">{providerCount} {l(providerCount === 1 ? 'listing' : 'listings', 'लिस्टिंग')}</p>
              <div className="providers-grid">
                {providers.map((provider) => (
                  <article className="provider-card" key={provider.id}>
                    <div className="provider-card-meta">
                      <span className="provider-trade">{tradeLabels[provider.trade]}</span>
                      {!provider.is_listed && <span className="provider-hidden">{l("Hidden", "छिपी हुई")}</span>}
                    </div>
                    <h3>{provider.name}</h3>
                    <p className="provider-location"><MapPin size={15} aria-hidden="true" />{provider.city}</p>
                    {provider.description && <p className="provider-description">{provider.description}</p>}
                    <div className="provider-card-actions">
                      {mine ? (
                        <>
                          <Link className="provider-button" href={directoryHref({ ...nextParams, page, edit: provider.id }, '#list-service')}>
                            <Pencil size={15} aria-hidden="true" /> {l("Edit", "बदलें")}
                          </Link>
                          <ProviderVisibility id={provider.id} listed={provider.is_listed} />
                        </>
                      ) : (
                        <>
                          <a className="provider-button" href={`tel:${provider.phone}`} aria-label={l(`Call ${provider.name}`, `${provider.name} को कॉल करें`)}><Phone size={15} aria-hidden="true" /> {l("Call", "कॉल करें")}</a>
                          <a className="provider-button" href={`https://wa.me/${provider.phone.slice(1)}`} target="_blank" rel="noreferrer" aria-label={l(`WhatsApp ${provider.name}`, `${provider.name} से व्हाट्सऐप पर बात करें`)}>
                            {l("WhatsApp", "व्हाट्सऐप")} <ArrowUpRight size={15} aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!unavailable && (page > 1 || offset + pageSize < providerCount) && (
            <nav className="provider-pagination" aria-label={l("Directory pages", "डायरेक्टरी के पेज")}>
              {page > 1 && <Link className="provider-button" href={directoryHref({ ...nextParams, page: page - 1 }, filterAnchor)}><ArrowLeft size={16} aria-hidden="true" /> {l("Previous", "पिछला")}</Link>}
              <span>{l("Page", "पेज")} {page}</span>
              {offset + pageSize < providerCount && <Link className="provider-button" href={directoryHref({ ...nextParams, page: page + 1 }, filterAnchor)}>{l("Next", "अगला")} <ArrowRight size={16} aria-hidden="true" /></Link>}
            </nav>
          )}
        </section>

        {!unavailable && (
          <section id="list-service" className="provider-listing-panel" aria-labelledby="provider-form-heading">
            <h2 id="provider-form-heading">{editProvider ? l("Edit listing", "लिस्टिंग बदलें") : l("List a service", "सेवा की लिस्टिंग जोड़ें")}</h2>
            <p>{l("Share the trade, service area and business contact so signed-in members can reach the provider.", "सेवा की श्रेणी, क्षेत्र और व्यवसाय का संपर्क नंबर साझा करें ताकि साइन इन किए हुए सदस्य संपर्क कर सकें।")}</p>
            {requestedEdit && !editProvider && <p className="provider-error" role="status">{l("That listing is unavailable. You can add a new listing below.", "वह लिस्टिंग उपलब्ध नहीं है। नीचे नई लिस्टिंग जोड़ सकते हैं।")}</p>}
            <ProviderForm key={editProvider?.id ?? 'new'} provider={editProvider ?? undefined} />
          </section>
        )}
      </div>
    </div>
  );
}
