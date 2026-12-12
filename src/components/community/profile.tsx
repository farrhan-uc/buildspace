'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '@/components/language-provider';
import { roles, type CommunityProfile } from '@/lib/community';
import { supabase } from '@/lib/supabase';
import { providerTrades } from '@/lib/service-providers';
import { communityRequest,communityWrite,errorLabel,label,uploadCommunityFile } from './client';
import { PhoneOtp } from './phone-otp';
import { Avatar, CommunityFeed } from './feed';

type ProfileData={profile:CommunityProfile|null;age?:number;posts:number;responses:number};

export function BuilderProfile({id,next}:{id?:string;next?:string}) {
  const {l,locale}=useLanguage();
  const router=useRouter();
  const [member,setMember]=useState<{id:string;verified:boolean}>();
  const [data,setData]=useState<ProfileData>();
  const [edit,setEdit]=useState(false);
  const [error,setError]=useState<unknown>();
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    const stop=new AbortController();
    async function load() {
      const {data:{user}}=await supabase.auth.getUser();
      if(!user) throw new Error('auth');
      const profile=await communityRequest<ProfileData>({scope:'profile',id:id??user.id},stop.signal);
      if(stop.signal.aborted)return;
      setMember({id:user.id,verified:Boolean(user.phone&&user.phone_confirmed_at)});
      setData(profile);setError(undefined);
    }
    void load().catch((e:unknown)=>{if(!stop.signal.aborted)setError(e);});
    return ()=>stop.abort();
  },[id,reload]);
  const own=Boolean(member&&(!id||id===member.id));
  const profile=data?.profile;
  return <div className="buildspace-home community-page"><div className="community-narrow">
    <Link href="/feed" className="community-link">{l('Community','समुदाय')}</Link>
    {error?<div role="alert" className="community-card">{errorLabel(error,l)} <button onClick={()=>{setError(undefined);setReload(n=>n+1);}}>{l('Try again','फिर कोशिश करें')}</button></div>:!member||!data
      ?<p role="status" className="community-card">{l('Loading profile…','प्रोफ़ाइल लोड हो रही है…')}</p>:<>
      {own&&!member.verified&&<section className="community-card"><h1>{l('Verify your mobile number','मोबाइल नंबर सत्यापित करें')}</h1><PhoneOtp mode="link" onVerified={()=>setReload(n=>n+1)}/></section>}
      {own&&member.verified&&(!profile||edit)?<ProfileForm data={data} onCancel={profile?()=>setEdit(false):undefined} onSaved={()=>{
        if(next){router.replace(next as '/feed');router.refresh();}else {setEdit(false);setReload(n=>n+1);}
      }}/>:profile&&<section className="community-card community-profile">
        <Avatar name={profile.name} path={profile.avatar}/>
        <div><h1>{profile.name}</h1><p><span className="community-chip">{label(profile.role,locale)}</span>{profile.trade&&' · '+label(profile.trade,locale)}{profile.city&&' · '+profile.city}</p></div>
        {own&&<button type="button" className="community-button" onClick={()=>setEdit(true)} disabled={!member.verified}>{l('Edit profile','प्रोफ़ाइल संपादित करें')}</button>}
        {profile.bio&&<p className="community-full">{profile.bio}</p>}
        <dl className="community-profile-stats community-full"><div><dt>{l('Member since','सदस्यता शुरू')}</dt><dd>{new Intl.DateTimeFormat(locale==='hi'?'hi-IN':'en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}).format(new Date(profile.member_since))}</dd></div><div><dt>{l('Posts','पोस्ट')}</dt><dd>{data.posts}</dd></div><div><dt>{l('Responses','जवाब')}</dt><dd>{data.responses}</dd></div></dl>
      </section>}
    </>}
  </div>{profile&&!edit&&<CommunityFeed author={profile.id}/>}</div>;
}

function ProfileForm({data,onSaved,onCancel}:{data:ProfileData;onSaved:()=>void;onCancel?:()=>void}){
  const {l,locale}=useLanguage();
  const p=data.profile;
  const [step,setStep]=useState(0);
  const [name,setName]=useState(p?.name??'');
  const [age,setAge]=useState(data.age?.toString()??'');
  const [role,setRole]=useState<CommunityProfile['role']>(p?.role??'homeowner');
  const [trade,setTrade]=useState(p?.trade??'');
  const [city,setCity]=useState(p?.city??'');
  const [pin,setPin]=useState(p?.pin??'');
  const [bio,setBio]=useState(p?.bio??'');
  const [avatar,setAvatar]=useState(p?.avatar??'');
  const [progress,setProgress]=useState<number>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<unknown>();
  const titles=[l('What is your full name?','आपका पूरा नाम क्या है?'),l('How old are you?','आपकी उम्र क्या है?'),l('Who are you?','आपकी भूमिका क्या है?'),l('Where do you work or build?','आप कहाँ काम या निर्माण करते हैं?'),l('Tell us about yourself','अपने बारे में बताएं')];
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(step<4){setStep(step+1);return;}
    setBusy(true);setError(undefined);
    try{await communityWrite('profile',{name,age:Number(age),role,trade:role==='provider'?trade:'',city,pin,bio,avatar});onSaved();}
    catch(e){setError(e);}finally{setBusy(false);}
  }
  return <section className="community-card"><h1>{l('Builder profile','बिल्डर प्रोफ़ाइल')}</h1><progress aria-label={l('Profile setup progress','प्रोफ़ाइल सेटअप की प्रगति')} value={step+1} max={5}/>
    <form className="community-form" onSubmit={submit} key={step}>
      <h2>{titles[step]}</h2>
      {step===0&&<label>{l('Full name','पूरा नाम')}<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>}
      {step===1&&<label>{l('Age (18 or older, private)','उम्र (18 या अधिक, निजी)')}<input type="number" required min={18} max={120} value={age} onChange={e=>setAge(e.target.value)}/></label>}
      {step===2&&<><label>{l('Role','भूमिका')}<select value={role} onChange={e=>setRole(e.target.value as CommunityProfile['role'])}>{roles.map(k=><option value={k} key={k}>{label(k,locale)}</option>)}</select></label>
        {role==='provider'&&<label>{l('Trade','काम का प्रकार')}<select required value={trade} onChange={e=>setTrade(e.target.value)}><option value="">{l('Select a trade','काम चुनें')}</option>{Object.keys(providerTrades).map(k=><option key={k} value={k}>{label(k,locale)}</option>)}</select></label>}</>}
      {step===3&&<div className="community-grid"><label>{l('City (optional, shown on profile)','शहर (वैकल्पिक, प्रोफ़ाइल पर दिखेगा)')}<input maxLength={80} value={city} onChange={e=>setCity(e.target.value)}/></label><label>{l('PIN code (optional)','पिन कोड (वैकल्पिक)')}<input pattern="[1-9][0-9]{5}" maxLength={6} inputMode="numeric" value={pin} onChange={e=>setPin(e.target.value)}/></label></div>}
      {step===4&&<><label>{l('Bio (optional)','परिचय (वैकल्पिक)')}<textarea maxLength={350} value={bio} onChange={e=>setBio(e.target.value)}/></label>
        {avatar&&<Avatar name={name} path={p?.avatar===avatar?avatar:undefined}/>}
        <label>{l('Profile photo (optional)','प्रोफ़ाइल फ़ोटो (वैकल्पिक)')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={progress!==undefined} onChange={async e=>{
          const file=e.target.files?.[0];if(!file)return;
          setError(undefined);setProgress(0);
          try{setAvatar((await uploadCommunityFile(file,setProgress)).path);}catch(error){setError(error);}finally{setProgress(undefined);}
        }}/></label>
        {avatar&&<button type="button" disabled={progress!==undefined} onClick={()=>setAvatar('')}>{l('Remove photo','फ़ोटो हटाएँ')}</button>}
        {progress!==undefined&&<progress aria-label={l('Uploading profile photo','प्रोफ़ाइल फ़ोटो अपलोड हो रही है')} value={progress} max={100}/>}</>}
      {Boolean(error)&&<p role="alert">{errorLabel(error,l)}</p>}
      <div className="community-actions">{step>0&&<button type="button" className="community-button" disabled={busy||progress!==undefined} onClick={()=>setStep(step-1)}>{l('Back','वापस')}</button>}
        {onCancel&&<button type="button" onClick={onCancel} disabled={busy||progress!==undefined}>{l('Cancel','रद्द करें')}</button>}
        <button type="submit" className="community-primary" disabled={busy||progress!==undefined}>{step===4?l('Save profile','प्रोफ़ाइल सहेजें'):l('Continue','जारी रखें')}</button>
      </div>
    </form>
  </section>;
}
