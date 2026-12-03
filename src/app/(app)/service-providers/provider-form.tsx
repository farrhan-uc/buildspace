'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { hindiProviderTrades, providerStatusText } from '@/lib/provider-language';
import { providerTrades, type ServiceProvider } from '@/lib/service-providers';
import { saveProvider, setProviderVisibility, type ProviderActionResult } from './actions';

type EditableProvider = Pick<ServiceProvider, 'id' | 'name' | 'trade' | 'city' | 'phone' | 'description'>;

export function ProviderForm({ provider }: { provider?: EditableProvider }) {
  const router = useRouter();
  const { l, t, locale } = useLanguage();
  const tradeLabels = locale === 'hi' ? hindiProviderTrades : providerTrades;
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<ProviderActionResult>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = new FormData(form);
    setPending(true);
    setStatus(undefined);

    try {
      const result = await saveProvider(input);
      setStatus(result);
      if (result.ok) {
        if (!provider) form.reset();
        router.refresh();
      }
    } catch {
      setStatus({ ok: false, code: 'network' });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="provider-form" onSubmit={submit}>
      {provider && <input type="hidden" name="id" value={provider.id} />}
      <label>{l("Business or provider name", "व्यवसाय या सेवा प्रदाता का नाम")}<input name="name" required minLength={2} maxLength={100} defaultValue={provider?.name} autoComplete="organization" /></label>
      <label>{l("Trade", "सेवा की श्रेणी")}
        <select name="trade" required defaultValue={provider?.trade ?? ''}>
          <option value="" disabled>{l("Choose a trade", "श्रेणी चुनें")}</option>
          {Object.entries(tradeLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>
      </label>
      <label>{l("City or service area", "शहर या सेवा का क्षेत्र")}<input name="city" required minLength={2} maxLength={80} defaultValue={provider?.city} placeholder={l("e.g. Kota, Rajasthan", "जैसे, कोटा, राजस्थान")} /></label>
      <label>{l("Business phone", "व्यावसायिक फ़ोन नंबर")}<input type="tel" name="phone" required maxLength={25} autoComplete="tel" defaultValue={provider?.phone} placeholder="+91…" /></label>
      <label>{l("Services offered (optional)", "सेवाओं का विवरण (वैकल्पिक)")}<textarea name="description" rows={3} maxLength={400} defaultValue={provider?.description} placeholder={l("Describe the work you take on.", "बताएँ कि आप कौन-कौन से काम करते हैं।")} /></label>
      <label className="provider-consent">
        <input type="checkbox" name="contactConsent" required />
        <span>{l("I have permission to share this business phone number with signed-in BuildSpace members.", "मुझे साइन इन किए हुए BuildSpace सदस्यों के साथ यह व्यावसायिक नंबर साझा करने की अनुमति है।")}</span>
      </label>
      {status && <p className={status.ok ? 'provider-success' : 'provider-error'} role={status.ok ? 'status' : 'alert'}>{providerStatusText(status.code, locale)}</p>}
      <div className="provider-form-actions">
        <button className="provider-button provider-button-primary" type="submit" disabled={pending}>
          {pending ? t('saving') : provider ? l("Save changes", "बदलाव सहेजें") : l("Publish listing", "लिस्टिंग प्रकाशित करें")} <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        {provider && <Link className="provider-button" href="/service-providers?view=mine">{l("Cancel", "रद्द करें")}</Link>}
      </div>
    </form>
  );
}

export function ProviderVisibility({ id, listed }: { id: string; listed: boolean }) {
  const router = useRouter();
  const { l, locale } = useLanguage();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<ProviderActionResult>();
  const Icon = listed ? EyeOff : Eye;

  async function toggle() {
    setPending(true);
    setStatus(undefined);
    try {
      const result = await setProviderVisibility(id, !listed);
      setStatus(result);
      if (result.ok) router.refresh();
    } catch {
      setStatus({ ok: false, code: 'network' });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button className="provider-button" type="button" disabled={pending} onClick={toggle}>
        <Icon size={16} aria-hidden="true" />{pending ? l("Updating…", "अपडेट हो रहा है…") : listed ? l("Hide listing", "लिस्टिंग छिपाएँ") : l("Publish again", "फिर से प्रकाशित करें")}
      </button>
      {status && <p className={status.ok ? 'provider-success' : 'provider-error'} role={status.ok ? 'status' : 'alert'}>{providerStatusText(status.code, locale)}</p>}
    </>
  );
}
