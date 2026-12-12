'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { communityRequest,communityWrite,label,relativeTime } from './client';

type Notice={id:string;kind:string;post_id:string;created_at:string;read_at:string|null};
export function CommunityNotifications(){
  const {l,locale}=useLanguage();
  const [state,setState]=useState<{items:Notice[];unread:number}>();
  const [failed,setFailed]=useState(false);
  function refresh(){void communityRequest<{items:Notice[];unread:number}>({scope:'notifications'}).then(data=>{setState(data);setFailed(false);}).catch(()=>setFailed(true));}
  useEffect(()=>{refresh();const timer=window.setInterval(refresh,45000);return ()=>clearInterval(timer);},[]);
  return <details className="community-bell" onToggle={e=>{if(e.currentTarget.open) refresh();}}>
    <summary className="build-header-action" aria-label={l('Notifications','सूचनाएँ')+(state?.unread?` (${state.unread})`:'')}><Bell size={18} aria-hidden="true"/>{Boolean(state?.unread)&&<span aria-hidden="true">{state?.unread}</span>}</summary>
    <div className="buildspace-home community-bell-list">
      <strong>{l('Notifications','सूचनाएँ')}</strong>
      {failed&&<p>{l('Notifications unavailable.','सूचनाएँ उपलब्ध नहीं हैं।')}</p>}
      {!failed&&state?.items.length===0&&<p>{l('No notifications yet.','अभी कोई सूचना नहीं है।')}</p>}
      {!failed&&!state&&<p role="status">{l('Loading…','लोड हो रहा है…')}</p>}
      {state?.items.map(item=><Link key={item.id} href={`/feed/${item.post_id}`} onClick={e=>e.currentTarget.closest('details')?.removeAttribute('open')}>
        <span>{label(item.kind,locale)}</span><small>{relativeTime(item.created_at,locale)}</small>
      </Link>)}
      {Boolean(state?.unread)&&<button type="button" onClick={()=>void communityWrite('read_notifications',{}).then(refresh).catch(()=>setFailed(true))}>{l('Mark all as read','सभी पढ़ी हुई करें')}</button>}
    </div>
  </details>;
}
