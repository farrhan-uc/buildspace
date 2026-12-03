'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { providerTrades, type ServiceProvider } from '@/lib/service-providers';
import { saveProvider, setProviderVisibility, type ProviderActionResult } from './actions';

type EditableProvider = Pick<ServiceProvider, 'id' | 'name' | 'trade' | 'city' | 'phone' | 'description'>;

export function ProviderForm({ provider }: { provider?: EditableProvider }) {
  const router = useRouter();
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
      setStatus({ ok: false, message: 'We could not reach the directory. Please try again.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="provider-form" onSubmit={submit}>
      {provider && <input type="hidden" name="id" value={provider.id} />}
      <label>Business or provider name<input name="name" required minLength={2} maxLength={100} defaultValue={provider?.name} autoComplete="organization" /></label>
      <label>Trade
        <select name="trade" required defaultValue={provider?.trade ?? ''}>
          <option value="" disabled>Choose a trade</option>
          {Object.entries(providerTrades).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>
      </label>
      <label>City or service area<input name="city" required minLength={2} maxLength={80} defaultValue={provider?.city} placeholder="e.g. Kota, Rajasthan" /></label>
      <label>Business phone<input type="tel" name="phone" required maxLength={25} autoComplete="tel" defaultValue={provider?.phone} placeholder="+91…" /></label>
      <label>Services offered (optional)<textarea name="description" rows={3} maxLength={400} defaultValue={provider?.description} placeholder="Describe the work you take on." /></label>
      <label className="provider-consent">
        <input type="checkbox" name="contactConsent" required />
        <span>I have permission to share this business phone number with signed-in BuildSpace members.</span>
      </label>
      {status && <p className={status.ok ? 'provider-success' : 'provider-error'} role={status.ok ? 'status' : 'alert'}>{status.message}</p>}
      <div className="provider-form-actions">
        <button className="provider-button provider-button-primary" type="submit" disabled={pending}>
          {pending ? 'Saving…' : provider ? 'Save changes' : 'Publish listing'} <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        {provider && <Link className="provider-button" href="/service-providers?view=mine">Cancel</Link>}
      </div>
    </form>
  );
}

export function ProviderVisibility({ id, listed }: { id: string; listed: boolean }) {
  const router = useRouter();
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
      setStatus({ ok: false, message: 'We could not reach the directory. Please try again.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button className="provider-button" type="button" disabled={pending} onClick={toggle}>
        <Icon size={16} aria-hidden="true" />{pending ? 'Updating…' : listed ? 'Hide listing' : 'Publish again'}
      </button>
      {status && <p className={status.ok ? 'provider-success' : 'provider-error'} role={status.ok ? 'status' : 'alert'}>{status.message}</p>}
    </>
  );
}
