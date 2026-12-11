'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { FileText, MapPin, MessagesSquare, Plus, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isRequirementSlot, requirementFileLimit, requirementSlots, type RequirementSlot } from '@/lib/requirement-files';

const categories = { material: 'Material', labour: 'Labour', contractor: 'Contractor' } as const;
type Category = keyof typeof categories;
type Post = { id:string; owner_id:string; category:Category; title:string; locality:string; details:string; status:'draft'|'open'|'closed'; created_at:string };
type Reply = { id:string; author_id:string; body:string };
const fields = 'id,owner_id,category,title,locality,details,status,created_at';
const initial = { category:'material' as Category, locality:'', title:'', details:'' };
const panel = 'rounded-2xl border border-emerald-950/10 bg-white p-4 shadow-sm sm:p-6';
const input = 'mt-1 block w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-[#17382a] focus:outline-emerald-700';
const solid = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#174e3a] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-950 disabled:opacity-50';
const plain = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#174e3a]/25 bg-white px-3 py-2 text-sm font-semibold text-[#174e3a] hover:bg-emerald-50 disabled:opacity-50';
const note = 'break-words whitespace-pre-wrap';
const slotLabel = (s:RequirementSlot) => s === 'document.pdf' ? 'Download PDF' : 'Site photo ' + s.slice(6,7);
const filesUrl = (id:string) => '/api/requirements/' + id + '/files';
function noContact(s:string) { return !/(?:[\w.%+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\s().-]*){10,})/i.test(s); }

export function RequirementsFeed() {
  const [db] = useState(() => createClient());
  const [uid,setUid] = useState('');
  const [posts,setPosts] = useState<Post[]>([]);
  const [category,setCategory] = useState<Category|'all'>('all');
  const [mine,setMine] = useState(false);
  const [area,setArea] = useState('');
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [info,setInfo] = useState('');
  const [error,setError] = useState('');
  const [showForm,setShowForm] = useState(false);
  const [edit,setEdit] = useState<Post|null>(null);
  const [data,setData] = useState(initial);
  const [files,setFiles] = useState<Partial<Record<RequirementSlot, File>>>({});
  const [rejectedFiles,setRejectedFiles] = useState<Partial<Record<RequirementSlot, string>>>({});
  const hasRejectedFiles = Object.values(rejectedFiles).some(Boolean);
  const [approved,setApproved] = useState(false);
  const [open,setOpen] = useState('');
  const [comments,setComments] = useState<Reply[]>([]);
  const [quotes,setQuotes] = useState<Reply[]>([]);
  const [attachments,setAttachments] = useState<RequirementSlot[]>([]);
  const [fileError,setFileError] = useState('');
  const [detailLoading,setDetailLoading] = useState(false);
  const [message,setMessage] = useState('');
  const [quote,setQuote] = useState('');
  const [reason,setReason] = useState('');

  const loadId = useRef(0);
  const refresh = useCallback(async () => {
    if (!uid) return;
    const load = ++loadId.current;
    setLoading(true);
    let q = db.from('requirement_posts').select(fields).order('created_at',{ascending:false}).limit(50);
    if (mine) q = q.eq('owner_id',uid);
    else q = q.eq('status','open');
    if (category !== 'all') q = q.eq('category',category);
    const place = area.trim().replace(/[%_\\]/g,'');
    if (place) q = q.ilike('locality','%' + place + '%');
    const result = await q;
    if (load !== loadId.current) return;
    setLoading(false);
    if (result.error) { setError('Feed could not be loaded. Try refreshing.'); return; }
    setPosts(result.data as Post[]);
  },[uid,db,category,area,mine]);

  useEffect(() => {
    let active = true;
    void db.auth.getUser().then(({data:{user}}: {data:{user: User | null}}) => {
      if (!active) return;
      if (!user || user.is_anonymous) { setLoading(false); setError('Sign in to open the Requirements Feed.'); return; }
      setUid(user.id);
    }).catch(() => { if (active) {setLoading(false);setError('Could not verify your login.');} });
    return () => {active=false;};
  },[db]);
  useEffect(() => { void refresh(); },[refresh]);

  const refreshDetail = useCallback(async (id:string, includeFiles = true) => {
    setDetailLoading(true);
    const [cm,qt] = await Promise.all([
      db.from('requirement_comments').select('id,author_id,body').eq('post_id',id).order('created_at',{ascending:false}).limit(50),
      db.from('requirement_quotes').select('id,author_id,body').eq('post_id',id).order('created_at',{ascending:false}).limit(50),
    ]);
    if (cm.error || qt.error) setError('Could not load the discussion.');
    setComments(cm.data ?? []);
    setQuotes(qt.data ?? []);
    if (includeFiles) {
      const out = await fetch(filesUrl(id)).then(async r => r.ok ? r.json() : null).catch(() => null);
      setAttachments(Array.isArray(out?.files) ? out.files.filter(isRequirementSlot) : []);
      setFileError(out ? '' : 'Attachments are unavailable right now.');
    }
    setDetailLoading(false);
  },[db]);

  function compose(post?:Post) {
    setError(''); setInfo(''); setEdit(post ?? null);
    setData(post ? {category:post.category,locality:post.locality,title:post.title,details:post.details} : initial);
    setFiles({}); setRejectedFiles({}); setApproved(false); setShowForm(true); setOpen('');
  }

  async function publish(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setInfo('');
    if (hasRejectedFiles) {setError('Replace or skip the rejected attachments before posting.');return;}
    const body = { ...data, locality:data.locality.trim(), title:data.title.trim(), details:data.details.trim() };
    if (!noContact([body.locality,body.title,body.details].join(' '))) {setError('Remove phone numbers and email addresses from the post.');return;}
    if (!approved) {setError('Confirm these details are okay to share with signed-in members.');return;}
    setBusy(true);
    try {
      let post = edit;
      if (!post) {
        const created = await db.from('requirement_posts').insert(body).select(fields).single();
        if (created.error) throw new Error(created.error.message.includes('Daily limit') ? 'Daily posting limit reached.' : 'Could not save the requirement.');
        post = created.data as Post;
        setEdit(post);
      } else {
        const saved = await db.from('requirement_posts').update(body).eq('id',post.id).select('id').single();
        if (saved.error) throw new Error('Could not save this requirement.');
      }
      if (post.status === 'draft') {
        for (const slot of requirementSlots) {
          const file = files[slot];
          if (!file) continue;
          const form = new FormData(); form.set('slot',slot); form.set('file',file);
          const response = await fetch(filesUrl(post.id),{method:'POST',body:form});
          if (!response.ok) {
            const err = await response.json().catch(() => null);
            throw new Error(typeof err?.error === 'string' ? err.error : 'Upload failed. Your draft is still saved.');
          }
        }
        const published = await db.from('requirement_posts').update({status:'open'}).eq('id',post.id).eq('status','draft').select('id').single();
        if (published.error) throw new Error('Could not publish. Your draft is still saved.');
      }
      setInfo(post.status === 'draft' ? 'Requirement posted.' : 'Changes saved.');
      setShowForm(false); setCategory('all'); setArea(''); setMine(true);
      await refresh();
    } catch(e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  async function discuss(post:Post) {
    if (open === post.id) {setOpen('');return;}
    setShowForm(false);setOpen(post.id);setComments([]);setQuotes([]);setAttachments([]);setError('');setInfo('');setMessage('');setQuote('');setReason('');setFileError('');
    await refreshDetail(post.id);
  }

  async function reply(event:FormEvent,post:Post,kind:'comment'|'quote'|'report') {
    event.preventDefault();setError('');setInfo('');setBusy(true);
    try {
      const body = (kind === 'comment' ? message : kind === 'quote' ? quote : reason).trim();
      if (!body) throw new Error('Write a message first.');
      if (kind === 'comment' && !noContact(body)) throw new Error('Remove phone numbers and email addresses from the comment.');
      const res = kind === 'report'
        ? await db.from('requirement_reports').insert({post_id:post.id,reason:body})
        : await db.from(kind === 'quote' ? 'requirement_quotes' : 'requirement_comments').insert({post_id:post.id,body});
      if (res.error) throw new Error(res.error.code === '23505' ? (kind === 'quote' ? 'You already sent a quote for this post.' : 'You already reported this post.') : res.error.message.includes('Hourly limit') ? 'Hourly comment limit reached.' : 'Could not send. Make sure the post is still open.');
      if (kind === 'comment') setMessage('');
      if (kind === 'quote') setQuote('');
      if (kind === 'report') setReason('');
      setInfo(kind === 'quote' ? 'Private quote sent.' : kind === 'report' ? 'Report submitted.' : 'Comment added.');
      if (kind !== 'report') await refreshDetail(post.id,false);
    } catch(e) { setError(e instanceof Error ? e.message : 'Could not send.'); }
    finally { setBusy(false); }
  }

  async function removeAttachment(post:Post, slot:RequirementSlot) {
    if (!window.confirm('Remove this attachment from the post? Copies already downloaded cannot be recalled.')) return;
    setBusy(true);setError('');setInfo('');
    try {
      const response = await fetch(filesUrl(post.id)+'?slot='+slot,{method:'DELETE'});
      if (!response.ok) throw new Error('Could not remove the attachment. Try again.');
      setAttachments(current => current.filter(file => file !== slot));
      setInfo('Attachment removed. Copies already downloaded cannot be recalled.');
    } catch(e) {
      setError(e instanceof Error ? e.message : 'Could not remove the attachment.');
    } finally {setBusy(false);}
  }

  async function close(post:Post) {
    setBusy(true);setError('');setInfo('');
    const {error:err} = await db.from('requirement_posts').update({status:'closed'}).eq('id',post.id).eq('status','open').select('id').single();
    if (err) setError('Could not close this post.');
    else {setInfo('Requirement closed. You can find it in My Posts.');setOpen('');await refresh();}
    setBusy(false);
  }

  return <div className="min-h-screen bg-[#eef1e9] px-4 py-7 text-[#172821] sm:px-8 sm:py-12">
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="rounded-3xl bg-[#17382a] p-6 text-white sm:flex sm:items-end sm:justify-between sm:gap-8 sm:p-9">
        <div><p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-emerald-200"><MessagesSquare size={17}/> BuildSpace · Requirements</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Site Requirements</h1><p className="mt-2 text-emerald-100">Material, labour ya contractor chahiye? Apne area mein post karo.</p></div>
        <button className="mt-5 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[#d9edb7] px-4 font-semibold text-[#17382a] disabled:opacity-50 sm:mt-0" disabled={!uid || busy} onClick={() => compose()}><Plus size={18}/> Post Requirement</button>
      </header>
      {info && <p role="status" className="rounded-xl bg-emerald-100 p-3 text-emerald-950">{info}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-100 p-3 text-rose-950">{error}</p>}
      {showForm && <form onSubmit={publish} className={panel + ' space-y-4'}>
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{edit?.status && edit.status !== 'draft' ? 'Edit requirement' : 'Nayi Requirement'}</h2><button type="button" className={plain} aria-label="Close form" disabled={busy} onClick={() => setShowForm(false)}><X size={17}/></button></div>
        <div className="grid gap-4 sm:grid-cols-2"><label>Category<select className={input} value={data.category} onChange={e => setData({...data,category:e.target.value as Category})}>{Object.entries(categories).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>
        <label>Site ka area ya PIN<input className={input} required minLength={2} maxLength={70} value={data.locality} placeholder="Borkhandi, Kota" onChange={e => setData({...data,locality:e.target.value})}/></label></div>
        <label className="block">Kya chahiye?<input className={input} required minLength={5} maxLength={120} value={data.title} placeholder="200 bags cement chahiye" onChange={e => setData({...data,title:e.target.value})}/></label>
        <label className="block">Details (optional)<textarea className={input} maxLength={2000} rows={3} value={data.details} onChange={e => setData({...data,details:e.target.value})}/></label>
        {(!edit || edit.status === 'draft') && <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-2 font-semibold">Attachments · optional · 3 MB each</legend>
          {requirementSlots.map(slot => <div key={slot}>
            <label>{slot === 'document.pdf' ? 'PDF' : slotLabel(slot)}
              <input className={input} type="file" disabled={busy} aria-invalid={Boolean(rejectedFiles[slot])} aria-describedby={rejectedFiles[slot] ? 'rejected-'+slot : undefined} accept={slot === 'document.pdf' ? 'application/pdf' : 'image/jpeg,image/png,image/webp'} onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const rejected = file.size > requirementFileLimit;
                if (rejected) e.target.value = '';
                setFiles(current => ({...current,[slot]:rejected ? undefined : file}));
                setRejectedFiles(current => ({...current,[slot]:rejected ? file.name : undefined}));
              }}/>
            </label>
            {rejectedFiles[slot] && <div className="mt-2 text-sm text-rose-950">
              <p id={'rejected-'+slot} role="alert" className="break-words">{rejectedFiles[slot]} wasn’t attached. Choose a file of 3 MB or less, or skip this selection.</p>
              <button type="button" className={plain+' mt-2'} disabled={busy} onClick={() => setRejectedFiles(current => ({...current,[slot]:undefined}))}>Skip this selection</button>
            </div>}
          </div>)}
          {edit?.status === 'draft' && <p className="text-sm text-stone-600 sm:col-span-2">Files already uploaded to this draft are kept. Selecting a new file replaces that slot.</p>}</fieldset>}
        <label className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm"><input className="mt-0.5" type="checkbox" required checked={approved} onChange={e => setApproved(e.target.checked)}/><span>Signed-in members can see and download attachments. I removed exact addresses, names, phone numbers and private details from the text and all drawing/BOQ pages being shared.</span></label>
        <button disabled={busy || hasRejectedFiles} className={solid}>{busy ? 'Saving…' : edit && edit.status !== 'draft' ? 'Save changes' : 'Post Requirement'}</button>
      </form>}
      <section aria-label="Filter requirements" className={panel + ' flex flex-wrap items-end gap-3'}>
        <div className="flex gap-2"><button className={mine ? plain : solid} aria-pressed={!mine} onClick={()=>{setOpen('');setMine(false);}}>Feed</button><button className={mine ? solid : plain} aria-pressed={mine} onClick={()=>{setOpen('');setMine(true);}}>My Posts</button></div>
        <label className="grow text-sm font-semibold">Site area or PIN<input className={input} maxLength={70} value={area} onChange={e=>setArea(e.target.value)} placeholder="Search area"/></label>
        <label className="grow text-sm font-semibold sm:grow-0">Category<select className={input} value={category} onChange={e=>setCategory(e.target.value as Category|'all')}><option value="all">All categories</option>{Object.entries(categories).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>
      </section>
      {loading && <p role="status" className={panel}>Loading requirements…</p>}
      {!loading && uid && !posts.length && !error && <p className={panel}>No matching requirements yet.</p>}
      {posts.map(post=><article key={post.id} className={panel + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold"><span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-950">{categories[post.category]}</span><span className="capitalize text-stone-600">{post.status}</span></div>
        <h2 className="break-words text-xl font-bold">{post.title}</h2><p className="flex items-center gap-1 break-words text-sm text-stone-600"><MapPin size={16} className="shrink-0"/>{post.locality}</p>
        {post.details && <p className={note}>{post.details}</p>}
        <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-3">
          <button className={plain} disabled={busy || detailLoading} aria-expanded={open === post.id} onClick={()=>void discuss(post)}><MessagesSquare size={16}/> {open === post.id ? 'Hide details' : post.status === 'draft' ? 'Draft files' : 'Files & comments'}</button>
          {post.owner_id === uid && <button className={plain} disabled={busy} onClick={()=>compose(post)}>{post.status === 'draft' ? 'Continue draft' : 'Edit'}</button>}
          {post.owner_id === uid && post.status === 'open' && <button className={plain} disabled={busy} onClick={()=>void close(post)}>Mark as Closed</button>}
        </div>
        {open === post.id && <section className="space-y-4 border-t border-stone-200 pt-4" aria-label="Requirement discussion">
          {detailLoading && <p role="status">Loading discussion…</p>}
          {fileError && <p className="text-sm text-amber-900">{fileError}</p>}
          <div className="flex flex-wrap gap-3">{attachments.map(slot=>{const url=filesUrl(post.id)+'?slot='+slot;return <div key={slot} className="flex flex-col items-start gap-1">
            {slot==='document.pdf'? <a className={plain} href={url}><FileText size={16}/>Download PDF</a>: <a href={url} target="_blank" rel="noreferrer"><img loading="lazy" className="h-24 w-28 rounded-xl object-cover" src={url} alt={slotLabel(slot)}/></a>}
            {post.owner_id===uid && <button className="min-h-11 text-sm font-semibold text-rose-800 underline disabled:opacity-50" aria-label={'Remove '+(slot==='document.pdf'?'PDF':slotLabel(slot))} disabled={busy} onClick={()=>void removeAttachment(post,slot)}>Remove file</button>}
          </div>;})}</div>
          {post.status !== 'draft' && <><h3 className="font-bold">Comments</h3>
          {!comments.length && !detailLoading && <p className="text-sm text-stone-600">No comments yet.</p>}
          {comments.map(c=><div key={c.id} className="rounded-xl bg-stone-100 p-3"><p className="text-sm font-semibold">{c.author_id===post.owner_id?'Post owner':c.author_id===uid?'You':'BuildSpace member'}</p><p className={note}>{c.body}</p></div>)}
          {post.status==='open' && <form className="flex flex-wrap items-end gap-2" onSubmit={e=>void reply(e,post,'comment')}><label className="min-w-0 grow">Apna comment likho<input className={input} value={message} required maxLength={600} onChange={e=>setMessage(e.target.value)}/></label><button className={solid} disabled={busy}>Send comment</button></form>}
          {!!quotes.length && <div className="space-y-2 rounded-xl bg-emerald-50 p-3"><h3 className="font-bold">Private quotes</h3>{quotes.map(q=><p key={q.id} className={note + ' rounded-lg bg-white p-3'}>{q.body}</p>)}</div>}
          {post.owner_id !== uid && post.status === 'open' && !quotes.some(q=>q.author_id===uid) && <details><summary className="cursor-pointer font-semibold text-emerald-900">Private quote bhejo</summary><form onSubmit={e=>void reply(e,post,'quote')} className="space-y-2 pt-2"><label className="block">Rate, kya included hai aur delivery ka time<textarea className={input} required minLength={2} maxLength={1200} value={quote} onChange={e=>setQuote(e.target.value)}/></label><button className={solid} disabled={busy}>Send private quote</button></form></details>}
          {post.owner_id !== uid && <details><summary className="cursor-pointer text-sm text-stone-600">Report post</summary><form onSubmit={e=>void reply(e,post,'report')} className="space-y-2 pt-2"><label className="block">Reason<input className={input} required minLength={3} maxLength={400} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className={plain} disabled={busy}>Submit report</button></form></details>}
          </>}
        </section>}
      </article>)}
    </div>
  </div>;
}
