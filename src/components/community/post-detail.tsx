'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/language-provider';
import { supabase } from '@/lib/supabase';
import { canPublish, type CommunityPost } from '@/lib/community';
import { amountValue,communityRequest,communityWrite,errorLabel,relativeTime } from './client';
import { PostCard,PostComposer } from './feed';
import { PhoneOtp } from './phone-otp';

type Comment={id:string;body:string;author_id:string;created_at:string;builder_profiles:{name:string}|null};
type Interest={id:string;message:string;quote:number|null;preferred_time:string|null;sender_id:string;owner_reply:string|null;phone?:string;sender:{name:string}|null};
type Detail={post:CommunityPost;comments:Comment[];interests:Interest[];hasComments:boolean;hasInterests:boolean};
type Report={type:'post'|'comment'|'user';id:string};
export function PostDetail({id}:{id:string}){
  const {l,locale}=useLanguage();
  const router=useRouter();
  const [data,setData]=useState<Detail>();
  const [user,setUser]=useState<{id:string;verified:boolean;profile:boolean;canPublish:boolean}>();
  const [error,setError]=useState<unknown>();
  const [loadError,setLoadError]=useState<unknown>();
  const [notice,setNotice]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [page,setPage]=useState(0);
  const [edit,setEdit]=useState(false);
  const [showInterest,setShowInterest]=useState(false);
  const [report,setReport]=useState<Report>();
  const [commentEdit,setCommentEdit]=useState<string>();
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    setLoadError(undefined);
    void Promise.all([communityRequest<Detail>({scope:'detail',id,page:String(page)},controller.signal),supabase.auth.getUser()]).then(async([next,auth])=>{
      if(!auth.data.user)throw new Error('auth');
      const me=auth.data.user;
      const profile=await communityRequest<{profile:object|null}>({scope:'profile',id:me.id},controller.signal);
      if(controller.signal.aborted)return;
      setData(next);setUser({id:me.id,verified:Boolean(me.phone&&me.phone_confirmed_at),profile:Boolean(profile.profile),canPublish:canPublish(me)});
    }).catch(e=>{if(!controller.signal.aborted)setLoadError(e);});
    return ()=>controller.abort();
  },[id,refresh,page]);
  const post=data?.post;
  const own=user?.id===post?.author_id;
  const canWrite=Boolean(user?.verified&&user.profile);
  const alreadyInterested=data?.interests.some(item=>item.sender_id===user?.id);
  const reload=()=>setRefresh(n=>n+1);
  const refreshFirst=()=>{setPage(0);reload();};
  async function perform(op:string,payload:object,success?:()=>void) {
    if(busy)return;
    setBusy(true);setError(undefined);setNotice('');
    try{await communityWrite(op,payload);success?.();refreshFirst();}
    catch(e){setError(e);}finally{setBusy(false);}
  }
  function sendComment(e:FormEvent<HTMLFormElement>,comment?:Comment) {
    e.preventDefault();
    const form=e.currentTarget;
    const body=String(new FormData(form).get('body')??'');
    void perform(comment?'edit_comment':'comment',{id:comment?.id??id,body},()=>{form.reset();setCommentEdit(undefined);});
  }
  function sendInterest(e:FormEvent<HTMLFormElement>,reply?:Interest) {
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    void perform(reply?'reply':'interest',{id:reply?.id??id,message:String(fields.get('message')??''),quote:amountValue(String(fields.get('quote')??'')),
      preferred_time:String(fields.get('preferred_time')??''),share:fields.get('share')==='on'},()=>{setShowInterest(false);setNotice(l('Response sent.','जवाब भेज दिया गया।'));});
  }
  return <div className="buildspace-home community-page"><div className="community-narrow">
    <Link href="/feed" className="community-link">{l('Back to My Feed','मेरी फ़ीड पर लौटें')}</Link>
    {loadError ? <p role="alert" className="community-card">{errorLabel(loadError,l)} <button onClick={reload}>{l('Try again','फिर कोशिश करें')}</button></p>
    : !data||!post?<p role="status" className="community-card community-skeleton">{l('Loading post…','पोस्ट लोड हो रही है…')}</p>:<>
      {edit?<PostComposer post={post} onSaved={()=>{setEdit(false);reload();}} onCancel={()=>setEdit(false)}/>:<PostCard detail post={post} canWrite={canWrite} onChange={updated=>setData({...data,post:updated})}/>}
      {user&&!user.verified&&!own&&<section className="community-card"><h2>{l('Verify your phone to respond','जवाब देने के लिए फ़ोन सत्यापित करें')}</h2><PhoneOtp mode="link" onVerified={reload}/></section>}
      {user?.verified&&!user.profile&&<p className="community-card"><Link href="/profile" className="community-link">{l('Complete your builder profile','बिल्डर प्रोफ़ाइल पूरी करें')}</Link></p>}
      {(canWrite || (own && user?.canPublish))&&<div className="community-card community-actions">
        {own?<><button className="community-button" onClick={()=>setEdit(!edit)}>{l('Edit post','पोस्ट संपादित करें')}</button>
          {!post.closed&&<button className="community-button" disabled={busy} onClick={()=>void perform('close',{id})}>{l('Requirement fulfilled','ज़रूरत पूरी हुई')}</button>}
          <button className="community-button" disabled={busy} onClick={()=>{if(window.confirm(l('Delete this post and its responses?','यह पोस्ट और इसके जवाब हटाएँ?')))void perform('delete_post',{id},()=>router.replace('/feed'));}}>{l('Delete post','पोस्ट हटाएँ')}</button></>:
          <><button className="community-button" onClick={()=>setReport({type:'post',id})}>{l('Report post','पोस्ट की रिपोर्ट करें')}</button>
          <button className="community-button" onClick={()=>setReport({type:'user',id:post.author_id})}>{l('Report author','लेखक की रिपोर्ट करें')}</button>
          <button className="community-button" disabled={busy} onClick={()=>{if(window.confirm(l('Block this member?','इस सदस्य को ब्लॉक करें?')))void perform('block',{id:post.author_id},()=>router.replace('/feed'));}}>{l('Block author','लेखक को ब्लॉक करें')}</button></>}
      </div>}
      {report&&<form className="community-card community-form" onSubmit={e=>{e.preventDefault();void perform('report',{...report,reason:String(new FormData(e.currentTarget).get('reason')??'')},()=>{setReport(undefined);setNotice(l('Report submitted.','रिपोर्ट भेज दी गई।'));});}}>
        <label>{l('Reason for reporting','रिपोर्ट का कारण')}<textarea name="reason" required minLength={3} maxLength={500}/></label>
        <div className="community-actions"><button disabled={busy} className="community-primary">{l('Submit report','रिपोर्ट भेजें')}</button><button type="button" onClick={()=>setReport(undefined)}>{l('Cancel','रद्द करें')}</button></div>
      </form>}
      {Boolean(error)&&<p role="alert" className="community-card">{errorLabel(error,l)}</p>}
      {notice&&<p role="status" className="community-card">{notice}</p>}
      <section className="community-card community-form" id="interest">
        <h2>{own?l('Interest inbox','इच्छुक लोगों के जवाब'):l('Interest','रुचि')}</h2>
        {canWrite&&!own&&!post.closed&&!alreadyInterested&&!showInterest&&<button className="community-primary" onClick={()=>setShowInterest(true)}>{l("I’m interested","मुझे रुचि है")}</button>}
        {canWrite&&!own&&showInterest&&<InterestForm busy={busy} onSubmit={e=>sendInterest(e)}/>}
        {data.interests.length===0&&(own||post.closed)&&<p>{l('No interests to show.','दिखाने के लिए कोई रुचि नहीं है।')}</p>}
        {data.interests.map(item=><article className="community-response" key={item.id}>
          <strong>{own?item.sender?.name:l('Your interest','आपकी रुचि')}</strong><p>{item.message}</p>
          {item.quote!==null&&<p>{l('Quote','कोटेशन')} · ₹{item.quote.toLocaleString('en-IN')}</p>}
          {item.preferred_time&&<p>{l('Preferred time','पसंदीदा समय')} · {item.preferred_time}</p>}
          {item.phone&&<a className="community-link" href={'tel:'+item.phone} dir="ltr">{item.phone.startsWith('+')?item.phone:'+'+item.phone}</a>}
          {item.owner_reply&&<p>{l('Owner reply','पोस्ट करने वाले का जवाब')} · {item.owner_reply}</p>}
          {own&&canWrite&&<details><summary>{l('Reply to interest','रुचि का जवाब दें')}</summary><InterestForm busy={busy} reply={item} onSubmit={e=>sendInterest(e,item)}/></details>}
        </article>)}
      </section>
      <section className="community-card community-form" id="responses">
        <h2>{l('Comments','टिप्पणियाँ')}</h2>
        {canWrite&&<form className="community-form" onSubmit={sendCommentSafe}>
          <label>{l('Write a comment (1,000 characters max)','टिप्पणी लिखें (अधिकतम 1,000 अक्षर)')}<textarea name="body" required maxLength={1000}/></label>
          <button className="community-primary" disabled={busy}>{l('Send comment','टिप्पणी भेजें')}</button>
        </form>}
        {data.comments.length===0&&<p>{l('No comments yet.','अभी कोई टिप्पणी नहीं है।')}</p>}
        {data.comments.map(comment=><article className="community-response" key={comment.id}>
          <p><Link className="community-link" href={`/profile/${comment.author_id}`}>{comment.builder_profiles?.name??l('Member','सदस्य')}</Link> · <time dateTime={comment.created_at}>{relativeTime(comment.created_at,locale)}</time></p>
          {commentEdit===comment.id?<form className="community-form" onSubmit={e=>sendComment(e,comment)}>
            <label>{l('Edit comment','टिप्पणी संपादित करें')}<textarea name="body" required maxLength={1000} defaultValue={comment.body}/></label>
            <div className="community-actions"><button className="community-primary" disabled={busy}>{l('Save','सहेजें')}</button><button type="button" onClick={()=>setCommentEdit(undefined)}>{l('Cancel','रद्द करें')}</button></div>
          </form>:<p className="community-body">{comment.body}</p>}
          {canWrite&&(comment.author_id===user?.id?<div className="community-actions"><button onClick={()=>setCommentEdit(comment.id)}>{l('Edit','संपादित करें')}</button>
            <button disabled={busy} onClick={()=>{if(window.confirm(l('Delete your comment?','अपनी टिप्पणी हटाएँ?')))void perform('delete_comment',{id:comment.id});}}>{l('Delete','हटाएँ')}</button></div>:
            <button onClick={()=>setReport({id:comment.id,type:'comment'})}>{l('Report comment','टिप्पणी की रिपोर्ट करें')}</button>)}
        </article>)}
      </section>
      {(page>0||data.hasComments||data.hasInterests)&&<div className="community-actions"><button className="community-button" disabled={page===0} onClick={()=>setPage(page-1)}>{l('Previous responses','पिछले जवाब')}</button><button className="community-button" disabled={!data.hasComments&&!data.hasInterests} onClick={()=>setPage(page+1)}>{l('More responses','और जवाब')}</button></div>}
    </>}
  </div></div>;
  function sendCommentSafe(e:FormEvent<HTMLFormElement>){sendComment(e);}
}

function InterestForm({busy,reply,onSubmit}:{busy:boolean;reply?:Interest;onSubmit:(e:FormEvent<HTMLFormElement>)=>void}){
  const {l}=useLanguage();
  return <form className="community-form" onSubmit={onSubmit}>
    <label>{l('Message (800 characters max)','संदेश (अधिकतम 800 अक्षर)')}<textarea name="message" required maxLength={800} defaultValue={reply?.owner_reply??''}/></label>
    {!reply&&<div className="community-grid"><label>{l('Quote (₹, optional)','कोटेशन (₹, वैकल्पिक)')}<input name="quote" type="number" min={0} max={2147483647}/></label><label>{l('Preferred time (optional)','पसंदीदा समय (वैकल्पिक)')}<input name="preferred_time" maxLength={80}/></label></div>}
    <label className="community-check"><input type="checkbox" name="share"/>{l('Share my phone number with this person','इस व्यक्ति के साथ मेरा फ़ोन नंबर साझा करें')}</label>
    <button className="community-primary" disabled={busy}>{reply?l('Send reply','जवाब भेजें'):l('Send interest','रुचि भेजें')}</button>
  </form>;
}
