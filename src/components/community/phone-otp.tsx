'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '@/components/language-provider';
import { supabase } from '@/lib/supabase';
import { indianPhone } from '@/lib/community';
import type { User } from '@supabase/supabase-js';

export const phoneAuthEnabled = process.env.NEXT_PUBLIC_PHONE_AUTH_ENABLED === 'true';

export function ReadOnlyNotice() {
  const { l } = useLanguage();
  return <p role="status">{l(
    'You can browse Community. Posting and responding require phone verification, which is temporarily unavailable.',
    'आप समुदाय की पोस्ट पढ़ सकते हैं। पोस्ट करने और जवाब देने के लिए फ़ोन सत्यापन ज़रूरी है, जो फ़िलहाल उपलब्ध नहीं है।'
  )}</p>;
}

export function PhoneOtp({mode,onVerified}:{mode:'signup'|'login'|'link';onVerified:(user:User)=>void|Promise<void>}) {
  const {l}=useLanguage();
  const [phone,setPhone]=useState('');
  const [pending,setPending]=useState('');
  const [otp,setOtp]=useState('');
  const [until,setUntil]=useState(0);
  const [remaining,setRemaining]=useState(0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState<[string,string] | null>(null);
  useEffect(()=>{
    const tick=()=>setRemaining(Math.max(0,Math.ceil((until-Date.now())/1000)));
    tick();
    if (!until) return;
    const timer=window.setInterval(tick,1000);
    return ()=>clearInterval(timer);
  },[until]);

  function showError(error:{code?:string;status?:number}, verifying:boolean) {
    if (error.status===429 || error.code?.includes('rate_limit')) {
      setUntil(Date.now()+60000);
      setMessage(['Too many attempts. Try again in a minute.','बहुत बार कोशिश हुई। एक मिनट बाद फिर कोशिश करें।']);
    } else if (verifying) {
      setMessage(['This code is incorrect or expired. Check it or request a new code.','कोड गलत है या उसकी अवधि समाप्त हो गई है। जाँचें या नया कोड मँगाएँ।']);
    } else if (error.code==='phone_exists') {
      setMessage(['This phone is already linked to an account.','यह फ़ोन पहले से किसी खाते से जुड़ा है।']);
    } else {
      setMessage(['Could not send a code. Check the number and try again.','कोड भेजा नहीं जा सका। नंबर जाँचें और फिर कोशिश करें।']);
    }
  }
  async function send() {
    const number=indianPhone(phone);
    if (!number) {
      setMessage(['Enter a valid 10-digit Indian mobile number.','10 अंकों का सही भारतीय मोबाइल नंबर डालें।']); return;
    }
    if (busy||remaining) return;
    setBusy(true); setMessage(null);
    try {
      const result=mode==='link'
        ? await supabase.auth.updateUser({phone:number})
        : await supabase.auth.signInWithOtp({phone:number,options:{shouldCreateUser:mode==='signup'}});
      if (result.error) showError(result.error,false);
      else {setPending(number);setOtp('');setUntil(Date.now()+60000);}
    } catch {setMessage(['Connection failed. Try again.','कनेक्शन विफल रहा। फिर कोशिश करें।']);}
    finally {setBusy(false);}
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) {await send();return;}
    if (busy || !/^\d{6}$/.test(otp)) return;
    setBusy(true);setMessage(null);
    try {
      const {data:before}=mode==='link' ? await supabase.auth.getUser() : {data:null};
      if (mode==='link' && !before?.user) {setMessage(['Please sign in again.','कृपया फिर साइन इन करें।']);return;}
      const result=await supabase.auth.verifyOtp({phone:pending,token:otp,type:mode==='link'?'phone_change':'sms'});
      if (result.error) {showError(result.error,true);return;}
      const {data:{user}}=await supabase.auth.getUser();
      if (user?.phone_confirmed_at && (mode!=='link'||user.id===before?.user?.id)) await onVerified(user);
      else setMessage(['Verification could not be completed. Try again.','सत्यापन पूरा नहीं हुआ। फिर कोशिश करें।']);
    } catch {setMessage(['Connection failed. Try again.','कनेक्शन विफल रहा। फिर कोशिश करें।']);}
    finally {setBusy(false);}
  }
  if (!phoneAuthEnabled) return <ReadOnlyNotice />;
  return <form className="account-fields" onSubmit={submit}>
    {pending ? <>
      <p role="status">{l('Code sent to','कोड भेजा गया')} <b dir="ltr">{pending}</b></p>
      <label>{l('Six-digit code','छह अंकों का कोड')}<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))}/></label>
    </>:<label>{l('Indian mobile number (+91)','भारतीय मोबाइल नंबर (+91)')}<input type="tel" autoComplete="tel-national" inputMode="tel" required maxLength={16} value={phone} onChange={e=>setPhone(e.target.value)}/></label>}
    {message&&<p className="account-error" role="alert">{l(...message)}</p>}
    <button className="account-submit" disabled={busy||(!pending&&remaining>0)}>{busy?l('Please wait…','कृपया प्रतीक्षा करें…'):pending?l('Verify phone','फ़ोन सत्यापित करें'):l('Send code','कोड भेजें')}</button>
    {pending&&<div className="community-actions">
      <button type="button" className="account-link" onClick={()=>void send()} disabled={busy||remaining>0}>{remaining?l(`Resend in ${remaining}s`,`${remaining} सेकंड बाद भेजें`):l('Resend code','कोड फिर भेजें')}</button>
      <button type="button" className="account-link" disabled={busy} onClick={()=>{setPending('');setOtp('');setMessage(null);}}>{l('Change number','नंबर बदलें')}</button>
    </div>}
  </form>;
}
