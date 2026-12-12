import type { Locale } from '@/lib/i18n';

export async function communityRequest<T>(params: Record<string,string>={}, signal?:AbortSignal):Promise<T> {
  return responseData(await fetch('/api/community?'+new URLSearchParams(params),{cache:'no-store',signal}));
}
export async function communityWrite<T = {id:string|null}>(op:string,payload:object):Promise<T> {
  return responseData(await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,payload})}));
}
async function responseData<T>(response:Response):Promise<T> {
  const data=await response.json().catch(()=>null);
  if (!response.ok || !data) throw new Error(data?.error ?? 'failed');
  return data;
}

export function errorLabel(error:unknown, l:(en:string,hi:string)=>string) {
  switch (error instanceof Error ? error.message : '') {
    case 'phone': return l('Verify your phone to continue.','जारी रखने के लिए फ़ोन सत्यापित करें।');
    case 'profile': return l('Complete your builder profile first.','पहले अपनी बिल्डर प्रोफ़ाइल पूरी करें।');
    case 'auth': return l('Sign in again to continue.','जारी रखने के लिए फिर साइन इन करें।');
    case 'limit': return l('Too many requests. Try again later.','बहुत अनुरोध हुए। बाद में फिर कोशिश करें।');
    case 'duplicate': return l('You have already sent this.','आप यह पहले ही भेज चुके हैं।');
    case 'closed': return l('This requirement is closed.','यह आवश्यकता बंद है।');
    case 'missing': return l('This item is unavailable.','यह जानकारी उपलब्ध नहीं है।');
    case 'media': return l('Check the file type and size, then try again.','फ़ाइल का प्रकार और आकार जाँचकर फिर कोशिश करें।');
    case 'invalid': return l('Check the highlighted fields and try again.','फ़ील्ड जाँचें और फिर कोशिश करें।');
    default: return l('My Feed is temporarily unavailable. Try again.','मेरी फ़ीड अभी उपलब्ध नहीं है। फिर कोशिश करें।');
  }
}

export async function uploadCommunityFile(file:File, progress:(percent:number)=>void) {
  const reservation=await communityWrite<{path:string;url:string}>('reserve_file',{name:file.name,mime:file.type,bytes:file.size});
  await new Promise<void>((resolve,reject)=>{
    const request=new XMLHttpRequest();
    request.open('PUT',reservation.url);
    request.setRequestHeader('x-upsert','false');
    request.timeout=120000;
    request.upload.onprogress=e=>{if(e.lengthComputable) progress(Math.round(e.loaded/e.total*95));};
    request.onload=()=>request.status>=200&&request.status<300?resolve():reject(new Error('media'));
    request.onerror=request.ontimeout=()=>reject(new Error('failed'));
    const body=new FormData();
    body.set('cacheControl','0');
    body.set('',file);
    request.send(body);
  });
  const media=await communityWrite<{path:string;name:string;mime:string}>('verify_file',{path:reservation.path});
  progress(100);
  return media;
}

export const attachmentUrl=(path:string)=>'/api/community?'+new URLSearchParams({scope:'file',path});
export const amountValue=(value:string)=>value.trim()===''?null:Number(value);
export const labels:Record<string,[string,string]>={
  contractor:['Contractor','ठेकेदार'],supplier:['Supplier','सप्लायर'],provider:['Service provider','सेवा प्रदाता'],homeowner:['New to construction','निर्माण में नए'],
  need:['Need','ज़रूरत'],offer:['Offer','प्रस्ताव'],question:['Question','सवाल'],update:['Update','अपडेट'],
  house:['House construction','घर का निर्माण'],waterproofing:['Waterproofing','वॉटरप्रूफिंग'],plumbing:['Plumbing','प्लंबिंग'],
  electrical:['Electrical','बिजली का काम'],painting:['Painting','पेंटिंग'],flooring:['Flooring','फ़्लोरिंग'],
  materials:['Material supply','सामग्री सप्लाई'],design:['Design / architect','डिज़ाइन / आर्किटेक्ट'],other:['Other','अन्य'],
  plumber:['Plumber','प्लंबर'],electrician:['Electrician','इलेक्ट्रीशियन'],painter:['Painter','पेंटर'],mason:['Mason','राजमिस्त्री'],
  carpenter:['Carpenter','बढ़ई'],tiler:['Tiler','टाइल मिस्त्री'],like:['Liked your post','आपकी पोस्ट पसंद की'],comment:['Commented on your post','आपकी पोस्ट पर टिप्पणी की'],
  interest:['Sent interest','रुचि भेजी'],reply:['Replied to your interest','आपकी रुचि का जवाब दिया'],
};
export function label(key:string,locale:Locale) {return labels[key]?.[locale==='hi'?1:0]??key;}

export function relativeTime(date:string,locale:Locale) {
  const minutes=Math.floor((Date.now()-Date.parse(date))/60000);
  const format=new Intl.RelativeTimeFormat(locale,{numeric:'auto'});
  if (minutes<60) return format.format(-Math.max(0,minutes),'minute');
  if (minutes<1440) return format.format(-Math.floor(minutes/60),'hour');
  return format.format(-Math.floor(minutes/1440),'day');
}
