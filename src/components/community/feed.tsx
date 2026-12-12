'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Camera, Check, FileText, Heart, MessageCircle, Plus, Search, SlidersHorizontal, MessagesSquare } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { categories, checkMedia, kinds, mediaTypes, roles, type CommunityMedia, type CommunityPost } from '@/lib/community';
import { amountValue,attachmentUrl,communityRequest,communityWrite,errorLabel,label,relativeTime,uploadCommunityFile } from './client';
import { PhoneOtp, phoneAuthEnabled, ReadOnlyNotice } from './phone-otp';

type Viewer={id:string;verified:boolean;canPublish:boolean;profile:{id:string;city:string|null;pin:string|null}|null};
type FeedData={user:Viewer;posts:CommunityPost[];more:boolean};
const initialFilters={search:'',place:'',category:'',kind:'',role:'',status:'',sort:'newest',view:''};

export function Avatar({name,path}:{name:string;path?:string|null}) {
  // eslint-disable-next-line @next/next/no-img-element
  return path?<img className="community-avatar" src={attachmentUrl(path)} alt="" width={44} height={44} loading="lazy"/>:<span className="community-avatar" aria-hidden="true">{Array.from(name.trim())[0]?.toUpperCase()}</span>;
}

export function CommunityFeed({author}:{author?:string}) {
  const router=useRouter();
  const {l,locale}=useLanguage();
  const [filters,setFilters]=useState(initialFilters);
  const [applied,setApplied]=useState(initialFilters);
  const [data,setData]=useState<FeedData>();
  const [error,setError]=useState<unknown>();
  const [loading,setLoading]=useState(true);
  const [page,setPage]=useState(0);
  const [refresh,setRefresh]=useState(0);
  const [compose,setCompose]=useState(false);
  const [showFilters,setShowFilters]=useState(false);
  const [gate,setGate]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    if(page===0)setData(previous=>previous ? {...previous,posts:[],more:false} : undefined);
    setLoading(true);setError(undefined);
    void communityRequest<FeedData>({...applied,author:author??'',offset:String(page*15)},controller.signal).then(next=>{
      if(!controller.signal.aborted)setData(previous=>page>0&&previous?{...next,posts:[...new Map([...previous.posts,...next.posts].map(post=>[post.id,post])).values()]}:next);
    }).catch(e=>{if(!controller.signal.aborted)setError(e);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[applied,author,page,refresh]);
  function reload(){setPage(0);setRefresh(n=>n+1);}
  function applyFilters(next: typeof initialFilters) {
    setPage(0);
    setFilters(next);
    setApplied(next);
    setShowFilters(false);
  }
  const views = [
    ['', l('All posts','सभी पोस्ट')],
    ['mine', l('My posts','मेरी पोस्ट')],
    ['responses', l('Responses received','मिले जवाब')],
  ];
  const filterCount = [applied.place,applied.category,applied.kind,applied.role,applied.status].filter(Boolean).length;
  const filtered = Boolean(filterCount || applied.search);

  const user=data?.user;
  const canWrite=Boolean(user?.verified&&user.profile);
  const readyToPost=Boolean(user?.canPublish&&user.profile);
  function startPost(){
    if (!user?.canPublish) {
      setGate(true);
      return;
    }
    if (!user.profile) {
      router.push('/profile?next=%2Ffeed&compose=1');
      return;
    }
    setCompose(true);
  }
  useEffect(()=>{
    if (!author && readyToPost && window.location.hash==='#create-post') {
      setCompose(true);
      window.history.replaceState(window.history.state,'',window.location.pathname);
    }
  },[author,readyToPost]);
  useEffect(()=>{
    if (compose && readyToPost) document.getElementById('community-post-title')?.focus();
  },[compose,readyToPost]);
  const update=(post:CommunityPost)=>setData(previous=>previous?{...previous,posts:previous.posts.map(p=>p.id===post.id?post:p)}:previous);
  return <div className={author?'community-narrow':'buildspace-home community-page'}><div className={author?'':'community-container'}>
    {!author && <header className="community-header">
      <Image src="/images/buildspace/structure.webp" alt="" fill priority sizes="(min-width: 1100px) 1100px, 100vw" />
      <div>
        <h1>{l('My Feed','मेरी फ़ीड')}</h1>
        <p>{l('Find a contractor, request a quote or share a site update.','ठेकेदार खोजें, कोटेशन माँगें या अपनी साइट की प्रगति साझा करें।')}</p>
        {!compose && <button type="button" disabled={!user} className="community-primary" onClick={startPost}>
          <Plus size={19} aria-hidden="true"/>{l('Create Post','पोस्ट बनाएँ')}
        </button>}
      </div>
    </header>}
    {!author&&user&&!user.canPublish&&!phoneAuthEnabled&&gate&&<section className="community-card"><ReadOnlyNotice /></section>}
    {!author&&user&&!user.verified&&phoneAuthEnabled&&<section className="community-card community-gate">
      <strong>{l('Verify your phone to join the conversation','भाग लेने के लिए अपना फ़ोन सत्यापित करें')}</strong>
      <button className="community-button" type="button" onClick={()=>setGate(!gate)}>{gate?l('Cancel','रद्द करें'):l('Verify phone','फ़ोन सत्यापित करें')}</button>
      {gate&&<div className="community-full"><PhoneOtp mode="link" onVerified={()=>{setGate(false);reload();}}/></div>}
    </section>}
    {!author&&user?.canPublish&&!user.profile&&<p>{l('Your first post starts with a short builder profile.','पहली पोस्ट से पहले अपनी बिल्डर प्रोफ़ाइल पूरी करें।')}</p>}
    {!author&&readyToPost&&compose&&<PostComposer location={user?.profile??undefined} onCancel={()=>setCompose(false)} onSaved={()=>{
      setCompose(false);
      setFilters(initialFilters);
      setApplied(initialFilters);
      reload();
    }}/>}
    <div className={author?'':'community-layout'}>
      {!author && <div className="feed-tools">
        <nav aria-label={l('Feed views','फ़ीड के विकल्प')} className="feed-views">
          {views.map(([view,title]) => <button key={view} type="button" aria-pressed={applied.view===view}
            onClick={()=>applyFilters({...applied,view})}>{title}</button>)}
        </nav>
        <form className="community-form" onSubmit={e=>{e.preventDefault();applyFilters({...filters});}}>
          <div className="feed-toolbar">
            <div className="feed-search">
              <input type="search" aria-label={l('Search posts','पोस्ट खोजें')} placeholder={l('Search posts, trades or materials','पोस्ट, काम या सामग्री खोजें')}
                maxLength={100} value={filters.search} onChange={e=>setFilters({...filters,search:e.target.value})}/>
              <button type="submit" aria-label={l('Search','खोजें')}><Search size={18} aria-hidden="true"/></button>
            </div>
            <select aria-label={l('Sort by','क्रम')} value={applied.sort} onChange={e=>applyFilters({...applied,sort:e.target.value})}>
              <option value="newest">{l('Newest first','सबसे नई')}</option>
              <option value="near">{l('Near me','मेरे पास')}</option>
              <option value="active">{l('Most active','सबसे सक्रिय')}</option>
            </select>
            <button type="button" className="community-button" aria-expanded={showFilters} aria-controls="feed-filters" onClick={()=>setShowFilters(!showFilters)}>
              <SlidersHorizontal size={17} aria-hidden="true"/>{l('Filters','फ़िल्टर')}{filterCount>0 && ' ('+filterCount+')'}
            </button>
          </div>
          <div id="feed-filters" className="feed-filters" hidden={!showFilters}>
        <label>{l('City / PIN','शहर / पिन')}<input maxLength={100} value={filters.place} onChange={e=>setFilters({...filters,place:e.target.value})}/></label>
        {([['category',categories,l('Category','श्रेणी')],['kind',kinds,l('Post type','पोस्ट का प्रकार')],['role',roles,l('Author role','लेखक की भूमिका')]] as const).map(([field,options,title])=><label key={field}>{title}<select value={filters[field]} onChange={e=>setFilters({...filters,[field]:e.target.value})}><option value="">{l('All','सभी')}</option>{options.map(value=><option key={value} value={value}>{label(value,locale)}</option>)}</select></label>)}
        <label>{l('Status','स्थिति')}<select value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">{l('All','सभी')}</option><option value="open">{l('Open','खुली')}</option><option value="closed">{l('Closed','बंद')}</option></select></label>
            <div className="community-actions">
              <button type="submit" className="community-primary">{l('Apply filters','फ़िल्टर लागू करें')}</button>
              <button type="button" className="community-button" onClick={()=>applyFilters({...initialFilters,view:applied.view})}>{l('Reset','रीसेट करें')}</button>
            </div>
          </div>
        </form>
      </div>}
      <div className="community-stream">
        {author&&<h2>{l('Posts','पोस्ट')}</h2>}
        {!author&&user?.canPublish&&!compose&&<button className="community-primary community-floating" type="button" onClick={startPost}><Plus size={20}/>{l('Create Post','पोस्ट बनाएँ')}</button>}
        {data?.posts.map(post=><PostCard key={post.id} post={post} canWrite={canWrite} onChange={update}/>)}
        {loading&&<div className="community-card community-skeleton" role="status">{l('Loading posts…','पोस्ट लोड हो रही हैं…')}</div>}
        {Boolean(error)&&<p role="alert" className="community-card">{errorLabel(error,l)} <button type="button" onClick={()=>setRefresh(n=>n+1)}>{l('Try again','फिर कोशिश करें')}</button></p>}
        {!loading&&!error&&data?.posts.length===0&&<section className="community-card feed-empty">
          <MessagesSquare size={30} aria-hidden="true"/>
          <h2>{filtered ? l('No matching posts','कोई मिलती पोस्ट नहीं मिली') :
            applied.view==='responses' ? l('No responses yet','अभी कोई जवाब नहीं आया') :
            author || applied.view==='mine' ? l('No posts yet','अभी कोई पोस्ट नहीं है') :
            l('What do you need for your site?','आपकी साइट के लिए क्या चाहिए?')}</h2>
          {filtered ? <button className="community-button" onClick={()=>applyFilters({...initialFilters,view:applied.view})}>{l('Clear filters','फ़िल्टर हटाएँ')}</button> :
            !author && <p>{applied.view==='responses' ? l('Replies to your posts will appear here.','आपकी पोस्ट के जवाब यहाँ दिखेंगे।') :
              l('Share your location, budget and timeline to help local builders respond.','अपना शहर, बजट और समय बताएँ ताकि स्थानीय बिल्डर जवाब दे सकें।')}</p>}
        </section>}
        {data?.more&&!error&&<button type="button" className="community-button" disabled={loading} onClick={()=>setPage(page+1)}>{l('Load more','और देखें')}</button>}
      </div>
    </div>
  </div></div>;
}

export function PostCard({post,canWrite,onChange,detail=false}:{post:CommunityPost;canWrite:boolean;onChange:(post:CommunityPost)=>void;detail?:boolean}) {
  const {l,locale}=useLanguage();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<unknown>();
  const [copied,setCopied]=useState(false);
  async function like(){
    if(busy)return;
    setBusy(true);setError(undefined);
    const liked=!post.liked;
    onChange({...post,liked,likes:post.likes+(liked?1:-1)});
    try{await communityWrite('like',{id:post.id,active:liked});}
    catch(e){onChange(post);setError(e);}
    finally{setBusy(false);}
  }
  const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
  return <article className="community-card community-post">
    <header className="community-post-byline">
      <Avatar name={post.author_name} path={post.author_avatar}/>
      <div><Link className="community-link" href={`/profile/${post.author_id}`}>{post.author_name}</Link><p><span className="community-chip">{label(post.author_role,locale)}</span><time dateTime={post.created_at}>{relativeTime(post.created_at,locale)}</time></p></div>
    </header>
    <div className="community-chips"><span>{label(post.kind,locale)}</span><span>{label(post.category,locale)}</span>{post.closed&&<span className="community-closed"><Check size={14}/>{l('Closed','बंद')}</span>}</div>
    {detail?<h1>{post.title}</h1>:<h2><Link href={`/feed/${post.id}`}>{post.title}</Link></h2>}
    <p className={detail?'community-body':'community-body community-body-preview'}>{post.body}</p>
    <ul className="community-post-facts">{(post.city||post.pin)&&<li>{[post.city,post.pin].filter(Boolean).join(' · ')}</li>}
      {post.area&&<li>{post.area.toLocaleString('en-IN')} {l('sq ft','वर्ग फ़ुट')}</li>}
      {(post.budget_min!==null||post.budget_max!==null)&&<li>{post.budget_min===null?l('Up to','अधिकतम')+' '+money(post.budget_max!):post.budget_max===null?l('From','से')+' '+money(post.budget_min):money(post.budget_min)+' – '+money(post.budget_max)}</li>}
      {post.timeline&&<li>{post.timeline}</li>}</ul>
    {post.media.length>0&&<div className="community-media">{post.media.map(file=>{
      const url=attachmentUrl(file.path);
      if(file.mime.startsWith('image/')){
        // eslint-disable-next-line @next/next/no-img-element
        return <a href={url} key={file.path} target="_blank" rel="noreferrer"><img src={url} alt={file.name} loading="lazy" width="360" height="230"/></a>;
      }
      if(file.mime.startsWith('video/'))return <div key={file.path}><video controls preload="none" src={url} aria-label={file.name}/><a className="community-link" href={url} target="_blank" rel="noreferrer">{file.name}</a></div>;
      return <a className="community-file" href={url} key={file.path} target="_blank" rel="noreferrer"><FileText size={19}/>{file.name}</a>;
    })}</div>}
    <footer className="community-post-footer">
      <button type="button" disabled={!canWrite||busy} aria-label={l('Like','पसंद')} aria-pressed={post.liked} onClick={()=>void like()}><Heart size={18} fill={post.liked?'currentColor':'none'}/>{post.likes}</button>
      <Link href={`/feed/${post.id}#responses`}><MessageCircle size={18}/>{post.comments} {l('Comments','टिप्पणियाँ')}</Link>
      <Link href={`/feed/${post.id}#interest`}>{post.interests} {l('Interested','इच्छुक')}</Link>
      <button type="button" onClick={()=>void navigator.clipboard.writeText(new URL('/feed/'+post.id,location.origin).href).then(()=>setCopied(true)).catch(setError)}>{copied?l('Link copied','लिंक कॉपी हुआ'):l('Copy link','लिंक कॉपी करें')}</button>
    </footer>
    {Boolean(error)&&<p role="alert">{errorLabel(error,l)}</p>}
  </article>;
}

type DraftMedia={file:File;url:string};
export function PostComposer({post,location,onCancel,onSaved}:{post?:CommunityPost;location?:{city:string|null;pin:string|null};onCancel:()=>void;onSaved:()=>void}) {
  const {l,locale}=useLanguage();
  const [kept,setKept]=useState(post?.media??[]);
  const [drafts,setDrafts]=useState<DraftMedia[]>([]);
  const [error,setError]=useState<unknown>();
  const [progress,setProgress]=useState<number>();
  const [busy,setBusy]=useState(false);
  const [title,setTitle]=useState(post?.title??'');
  const [body,setBody]=useState(post?.body??'');
  useEffect(()=>()=>drafts.forEach(item=>URL.revokeObjectURL(item.url)),[drafts]);
  function addFiles(files:FileList|null){
    const selection=Array.from(files??[]);
    if(!selection.length)return;
    if(kept.length+drafts.length+selection.length>5 || selection.some(file=>!checkMedia(file.name,file.type,file.size))){setError(new Error('media'));return;}
    setError(undefined);
    setDrafts([...drafts.map(({file})=>({file,url:URL.createObjectURL(file)})),...selection.map(file=>({file,url:URL.createObjectURL(file)}))]);
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const values=new FormData(e.currentTarget);
    const get=(key:string)=>String(values.get(key)??'');
    const min=amountValue(get('budget_min')),max=amountValue(get('budget_max'));
    if(min!==null&&max!==null&&min>max){setError(new Error('invalid'));return;}
    setBusy(true);setError(undefined);
    try{
      const media=kept.map(x=>x.path);
      for(let i=0;i<drafts.length;i++){
        setProgress(Math.floor(i/drafts.length*100));
        const uploaded=await uploadCommunityFile(drafts[i].file,p=>setProgress(Math.floor((i+p/100)/drafts.length*100)));
        media.push(uploaded.path);
      }
      await communityWrite(post?'edit_post':'post',{id:post?.id,kind:get('kind'),category:get('category'),title,body,city:get('city'),pin:get('pin'),
        area:amountValue(get('area')),budget_min:min,budget_max:max,timeline:get('timeline'),media});
      onSaved();
    }catch(e){setError(e);}finally{setBusy(false);setProgress(undefined);}
  }
  return <form className="community-card community-form" onSubmit={submit}>
    <h2>{post?l('Edit post','पोस्ट संपादित करें'):l('Create a post','पोस्ट बनाएँ')}</h2>
    <fieldset disabled={busy} className="community-form">
      <div className="community-grid"><label>{l('Post type','पोस्ट का प्रकार')}<select name="kind" defaultValue={post?.kind??'need'}>{kinds.map(key=><option value={key} key={key}>{label(key,locale)}</option>)}</select></label>
        <label>{l('Category','श्रेणी')}<select name="category" defaultValue={post?.category??'house'}>{categories.map(key=><option value={key} key={key}>{label(key,locale)}</option>)}</select></label></div>
      <label>{l('Title','शीर्षक')} <small>{title.length}/120</small><input id="community-post-title" required minLength={5} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <label>{l('Description','विवरण')} <small>{body.length}/2500</small><textarea required rows={4} minLength={10} maxLength={2500} value={body} onChange={e=>setBody(e.target.value)}/></label>
      <details><summary>{l('Location, area, budget and timeline','स्थान, क्षेत्रफल, बजट और समय')}</summary>
        <div className="community-grid">
          <label>{l('City','शहर')}<input name="city" maxLength={80} defaultValue={post?.city??location?.city??''}/></label>
          <label>{l('PIN code','पिन कोड')}<input name="pin" pattern="[1-9][0-9]{5}" inputMode="numeric" maxLength={6} defaultValue={post?.pin??location?.pin??''}/></label>
          <label>{l('Built-up area (sq ft)','निर्मित क्षेत्रफल (वर्ग फ़ुट)')}<input name="area" type="number" min={1} max={10000000} defaultValue={post?.area??''}/></label>
          <label>{l('Timeline','समय सीमा')}<input name="timeline" maxLength={80} defaultValue={post?.timeline??''}/></label>
          <label>{l('Budget from (₹)','बजट से (₹)')}<input name="budget_min" type="number" min={0} max={2147483647} defaultValue={post?.budget_min??''}/></label>
          <label>{l('Budget to (₹)','बजट तक (₹)')}<input name="budget_max" type="number" min={0} max={2147483647} defaultValue={post?.budget_max??''}/></label>
        </div>
      </details>
      <label><span className="community-icon-label"><Camera size={17}/>{l('Photos, videos or PDFs','फ़ोटो, वीडियो या PDF')}</span>
        <small>{l('Up to 5 files. Images 5 MB, PDFs 10 MB, videos 50 MB.','अधिकतम 5 फ़ाइलें। फ़ोटो 5 MB, PDF 10 MB, वीडियो 50 MB।')}</small>
        <input type="file" multiple accept={Object.keys(mediaTypes).join(',')} onChange={e=>{addFiles(e.target.files);e.target.value='';}}/>
      </label>
      {(kept.length>0||drafts.length>0)&&<ul className="community-drafts">
        {kept.map(file=><li key={file.path}><a href={attachmentUrl(file.path)} target="_blank" rel="noreferrer">{file.name}</a><button type="button" aria-label={l('Remove','हटाएँ')+' '+file.name} onClick={()=>setKept(kept.filter(x=>x.path!==file.path))}>×</button></li>)}
        {drafts.map(({file,url},idx)=><li key={url}>
          {/* The draft URL points to a browser-local Blob. */}
          {// eslint-disable-next-line @next/next/no-img-element
            file.type.startsWith('image/')&&<img src={url} alt={file.name} loading="lazy"/>}
          {file.type.startsWith('video/')&&<video src={url} aria-label={file.name} preload="none" controls playsInline/>}
          <a href={url} target="_blank" rel="noreferrer">{file.name}</a>
          <button type="button" aria-label={l('Remove','हटाएँ')+' '+file.name} onClick={()=>setDrafts(drafts.filter((_,i)=>i!==idx).map(({file})=>({file,url:URL.createObjectURL(file)})))}>×</button>
        </li>)}
      </ul>}
      <div className="community-actions"><button type="submit" className="community-primary">{post?l('Save changes','बदलाव सहेजें'):l('Publish post','पोस्ट प्रकाशित करें')}</button><button type="button" className="community-button" onClick={onCancel}>{l('Cancel','रद्द करें')}</button></div>
    </fieldset>
    {busy&&<p role="status">{l('Saving post…','पोस्ट सहेजी जा रही है…')}</p>}
    {progress!==undefined&&<progress aria-label={l('Upload progress','अपलोड की प्रगति')} value={progress} max={100}/>}
    {Boolean(error)&&<p role="alert">{errorLabel(error,l)}</p>}
  </form>;
}
