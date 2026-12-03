'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/components/language-provider';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { supabase } from '@/lib/supabase';

export default function SettingsPage() {
  const { t, l } = useLanguage();
  const [name, setName] = useState('');
  const [city, setCity] = useState('Kota, Rajasthan');
  const [status, setStatus] = useState<'saved' | 'error'>();
  useEffect(() => { void (async () => { const { data } = await supabase.auth.getUser(); if (!data.user) return; const { data: profile } = await supabase.from('profiles').select('name, city').eq('id', data.user.id).maybeSingle(); setName(profile?.name ?? data.user.user_metadata?.name ?? ''); setCity(profile?.city ?? 'Kota, Rajasthan'); })(); }, []);
  const saveProfile = async () => { const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const { error } = await supabase.from('profiles').upsert({ id: user.id, name: name.trim().slice(0, 120), city: city.trim().slice(0, 120) }); setStatus(error ? 'error' : 'saved'); setTimeout(() => setStatus(undefined), 2500); };
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-4xl font-semibold text-paper">{t('settings')}</h1>
      <div className="mt-8 space-y-6 rounded-[28px] border border-white/10 bg-white/5 p-6">
        <div>
          <div className="text-sm uppercase tracking-[0.2em] text-brass">{l("Profile", "प्रोफ़ाइल")}</div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <label className="block text-sm text-slate-200">
              {l("Name", "नाम")}
              <input aria-label={l("Name", "नाम")} value={name}
              onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper" />
            </label>
            <label className="block text-sm text-slate-200">
              {l("Default region", "डिफ़ॉल्ट क्षेत्र")}
              <input aria-label={t('defaultRegion')} value={city}
              onChange={(event) => setCity(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 text-paper" />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={saveProfile} className="rounded-full bg-brass px-5 py-2.5 text-sm font-medium text-slate-950">{l("Save profile", "प्रोफ़ाइल सहेजें")}</button>
          {status === 'saved' && <span role="status" className="text-sm text-emerald-300">{t('saved')}</span>}
          {status === 'error' && <span role="alert" className="text-sm text-rose-300">{t('somethingWrong')}</span>}
        </div>

        <LocaleSwitcher />

        <div>
          <div className="text-sm uppercase tracking-[0.2em] text-brass">{t('ratePreferences')}</div>
          <div className="mt-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-slate-300">
            {l("Estimates start with example rates. Enter your contractor’s or supplier’s rates in the project wizard.", "अनुमान उदाहरण की दरों से शुरू होते हैं। प्रोजेक्ट बनाते समय अपने ठेकेदार या सप्लायर की दरें भरें।")}
          </div>
        </div>

        <div>
          <div className="text-sm uppercase tracking-[0.2em] text-brass">{t('accessibility')}</div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300">
              {l("Buttons and text use high contrast throughout the workspace.", "पूरे कार्यक्षेत्र में बटन और टेक्स्ट को साफ़ दिखाने के लिए रंगों का अच्छा कॉन्ट्रास्ट रखा गया है।")}
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300">
              {l("Form fields have labels, and key project pages are available in the header.", "फ़ॉर्म के हर फ़ील्ड का लेबल है और प्रोजेक्ट के मुख्य पेज हेडर से खुलते हैं।")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
