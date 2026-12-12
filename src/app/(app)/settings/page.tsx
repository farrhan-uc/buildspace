'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Calculator, Check, ChevronRight, Languages, Mail, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '@/components/language-provider';
import { LocaleToggle } from '@/components/locale-switcher';
import { supabase } from '@/lib/supabase';
import '../../home.css';
import './settings.css';

const defaultRegion = 'Kota, Rajasthan';
const maxLength = 120;

type ProfileFields = { name: string; city: string };
type LoadedProfile = { id: string; email?: string; fields: ProfileFields; exists: boolean };
type ProfileStatus = 'loading' | 'ready' | 'signedOut' | 'loadError' | 'saving' | 'saved' | 'saveError';

export default function SettingsPage() {
  const { t, l } = useLanguage();
  const [profile, setProfile] = useState<LoadedProfile>();
  const [draft, setDraft] = useState<ProfileFields>({ name: '', city: defaultRegion });
  const [status, setStatus] = useState<ProfileStatus>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!active) return;
        if (!user) {
          setStatus(authError?.name === 'AuthRetryableFetchError' ? 'loadError' : 'signedOut');
          return;
        }

        const { data, error } = await supabase.from('profiles').select('name, city').eq('id', user.id).maybeSingle();
        if (!active) return;
        if (error) {
          setStatus('loadError');
          return;
        }

        const metadataName = user.user_metadata?.name;
        const fields = {
          name: data?.name ?? (typeof metadataName === 'string' ? metadataName : ''),
          city: data?.city ?? defaultRegion,
        };
        setProfile({ id: user.id, email: user.email, fields, exists: data !== null });
        setDraft(fields);
        setStatus('ready');
      } catch {
        if (active) setStatus('loadError');
      }
    }

    void loadProfile();
    return () => { active = false; };
  }, [loadAttempt]);

  const dirty = Boolean(profile && (draft.name !== profile.fields.name || draft.city !== profile.fields.city));
  const saving = status === 'saving';
  const signedOut = status === 'signedOut';
  const profileTitle = l('My Profile', 'मेरी प्रोफ़ाइल');
  const languageTitle = t('language');
  const ratesTitle = l('Estimate rates', 'अनुमान की दरें');
  const sectionLinks = [
    { href: '#profile', label: profileTitle, icon: UserRound },
    { href: '#language', label: languageTitle, icon: Languages },
    { href: '#rates', label: ratesTitle, icon: Calculator },
  ];

  function updateField(field: keyof ProfileFields, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    if (status !== 'ready') setStatus('ready');
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || saving || signedOut || (profile.exists && !dirty)) return;
    setStatus('saving');

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError?.name === 'AuthRetryableFetchError') {
        setStatus('saveError');
        return;
      }
      if (user?.id !== profile.id) {
        setStatus('signedOut');
        return;
      }

      const fields = { name: draft.name.trim().slice(0, maxLength), city: draft.city.trim().slice(0, maxLength) };
      const { error } = await supabase.from('profiles').upsert({ id: user.id, ...fields });
      if (error) {
        setStatus('saveError');
        return;
      }
      setProfile({ ...profile, fields, exists: true });
      setDraft(fields);
      setStatus('saved');
    } catch {
      setStatus('saveError');
    }
  }

  return (
    <div className="buildspace-home settings-page">
      <div className="home-container settings-container">
        <header className="settings-masthead">
          <h1>{t('settings')}</h1>
          <p>{l('Manage your profile, display language and estimate rates.', 'अपनी प्रोफ़ाइल और भाषा सँभालें और लागत अनुमान की दरें बदलें।')}</p>
        </header>

        <div className="settings-layout">
          <nav className="settings-navigation" aria-label={l('Settings sections', 'सेटिंग्स के अनुभाग')}>
            <ul>
              {sectionLinks.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <a href={href}><Icon size={18} aria-hidden="true" />{label}<ChevronRight size={15} aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="settings-sections">
            <section className="settings-card" id="profile" aria-labelledby="settings-profile-heading" tabIndex={-1}>
              <header className="settings-card-heading">
                <h2 id="settings-profile-heading">{profileTitle}</h2>
                <p>{l('Update your name and default region.', 'अपना नाम और डिफ़ॉल्ट क्षेत्र बदलें।')}</p>
                <Link className="home-text-link" href="/profile">
                  {l('Manage builder profile', 'बिल्डर प्रोफ़ाइल प्रबंधित करें')}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </header>

              {status === 'loading' && <p className="settings-profile-message" role="status">{l('Loading your profile…', 'आपकी प्रोफ़ाइल लोड हो रही है…')}</p>}
              {status === 'loadError' && (
                <div className="settings-profile-message">
                  <p role="alert">{l('Your profile could not be loaded.', 'आपकी प्रोफ़ाइल लोड नहीं हो सकी।')}</p>
                  <button type="button" className="home-text-link" onClick={() => { setStatus('loading'); setLoadAttempt((attempt) => attempt + 1); }}>
                    {l('Try again', 'फिर कोशिश करें')} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
              {signedOut && (
                <div className="settings-profile-message">
                  <p role="alert">{l('Sign in again to edit your profile.', 'प्रोफ़ाइल बदलने के लिए फिर से साइन इन करें।')}</p>
                  <Link href="/login" className="home-text-link">{t('signIn')} <ArrowRight size={16} aria-hidden="true" /></Link>
                </div>
              )}
              {profile && !signedOut && (
                <>
                  {profile.email && (
                    <div className="settings-account">
                      <span className="settings-account-icon"><Mail size={18} aria-hidden="true" /></span>
                      <div>
                        <p className="settings-account-label">{l('Sign-in email', 'साइन इन का ईमेल')}</p>
                        <p className="settings-account-value" dir="auto">{profile.email}</p>
                      </div>
                    </div>
                  )}
                  <form className="settings-profile-form" onSubmit={saveProfile}>
                    <div className="settings-fields">
                      <div className="settings-field">
                        <label htmlFor="settings-name">{t('name')}</label>
                        <input id="settings-name" name="name" autoComplete="name" maxLength={maxLength} disabled={saving} value={draft.name}
                          onChange={(event) => updateField('name', event.currentTarget.value)} />
                      </div>
                      <div className="settings-field">
                        <label htmlFor="settings-city">{t('defaultRegion')}</label>
                        <input id="settings-city" name="city" aria-describedby="settings-city-hint" maxLength={maxLength} disabled={saving} value={draft.city}
                          onChange={(event) => updateField('city', event.currentTarget.value)} />
                        <p id="settings-city-hint">{l('City and state, for example Kota, Rajasthan.', 'शहर और राज्य, जैसे कोटा, राजस्थान।')}</p>
                      </div>
                    </div>
                    <div className="settings-form-footer">
                      <div className="settings-save-feedback">
                        {status === 'saved' && <p className="settings-saved" role="status"><Check size={16} aria-hidden="true" />{l('Profile saved.', 'प्रोफ़ाइल सहेज ली गई।')}</p>}
                        {status === 'saveError' && <p className="settings-error" role="alert">{l('Could not save your profile. Try again.', 'प्रोफ़ाइल सहेजी नहीं जा सकी। फिर कोशिश करें।')}</p>}
                      </div>
                      <div className="settings-form-actions">
                        {dirty && <button type="button" className="home-text-link" disabled={saving} onClick={() => { setDraft(profile.fields); setStatus('ready'); }}>
                          {l('Discard changes', 'बदलाव हटाएँ')}
                        </button>}
                        <button type="submit" className="home-button home-button-accent" disabled={saving || (profile.exists && !dirty)}>
                          {saving ? t('saving') : l('Save profile', 'प्रोफ़ाइल सहेजें')}
                        </button>
                      </div>
                    </div>
                  </form>
                </>
              )}
            </section>

            <section className="settings-card settings-language" id="language" aria-labelledby="settings-language-heading" tabIndex={-1}>
              <header className="settings-card-heading">
                <h2 id="settings-language-heading">{languageTitle}</h2>
                <p>{l('Changes apply immediately and are remembered in this browser.', 'भाषा तुरंत बदलती है और आपकी पसंद इस ब्राउज़र में याद रहती है।')}</p>
              </header>
              <LocaleToggle className="build-locale-toggle settings-language-toggle" />
            </section>

            <section className="settings-card" id="rates" aria-labelledby="settings-rates-heading" tabIndex={-1}>
              <header className="settings-card-heading">
                <h2 id="settings-rates-heading">{ratesTitle}</h2>
                <p>{l('Start with an example budget or enter the rates from your own quote.', 'उदाहरण के बजट से शुरू करें या अपने कोटेशन की दरें भरें।')}</p>
              </header>
              <div className="settings-rate-links">
                <Link className="home-text-link" href="/stages#estimator">{l('Open quick estimator', 'झटपट लागत अनुमान खोलें')} <ArrowUpRight size={16} aria-hidden="true" /></Link>
                <Link className="home-text-link" href="/projects/new#estimate-rates">{l('Edit rates in a project', 'प्रोजेक्ट की दरें बदलें')} <ArrowUpRight size={16} aria-hidden="true" /></Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
