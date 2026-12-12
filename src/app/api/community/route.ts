import { createClient as createAdmin } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { createClient } from '@/lib/supabase/server';
import { canPublish, checkMedia, matchesMedia, mediaBucket, mutations } from '@/lib/community';
import { isProjectId } from '@/lib/project-path';

const headers = { 'Cache-Control':'private, no-store' };
const json = (body: object, status=200) => Response.json(body,{status,headers});
function adminClient() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createAdmin(url,key,{auth:{persistSession:false,autoRefreshToken:false}}) : null;
}
const reservedPath = /^[\da-f-]{36}\/[\da-f-]{36}\.[a-z0-9]{2,5}$/i;
const errors: Record<string,number> = {auth:401,phone:403,profile:403,limit:429,duplicate:409,closed:409,missing:404,media:400,invalid:400};
function databaseError(error: {message:string;code?:string}) {
  const status=errors[error.message];
  if (status) return json({error:error.message},status);
  if (error.code?.startsWith('22') || error.code?.startsWith('23')) return json({error:'invalid'},400);
  return json({error:'failed'},503);
}

export async function GET(request: Request) {
  const client=await createClient();
  const {data:{user}}=await client.auth.getUser();
  if (!user) return json({error:'auth'},401);
  const params=new URL(request.url).searchParams;
  const scope=params.get('scope');
  if (scope==='file') {
    const path=params.get('path') ?? '';
    if (!reservedPath.test(path)) return json({error:'missing'},404);
    const [media,avatar]=await Promise.all([
      client.from('feed_media').select('path').eq('path',path).maybeSingle(),
      client.from('builder_profiles').select('id').eq('avatar',path).limit(1).maybeSingle(),
    ]);
    if (!media.data && !avatar.data) return json({error:'missing'},404);
    const signed=await adminClient()?.storage.from(mediaBucket).createSignedUrl(path,300);
    return signed?.data ? new Response(null,{status:302,headers:{...headers,Location:signed.data.signedUrl,'Referrer-Policy':'no-referrer'}}) : json({error:'failed'},503);
  }
  if (scope==='notifications') {
    const [items,unread]=await Promise.all([
      client.from('feed_notifications').select('id,kind,post_id,created_at,read_at').eq('recipient',user.id).order('created_at',{ascending:false}).limit(30),
      client.from('feed_notifications').select('id',{head:true,count:'exact'}).eq('recipient',user.id).is('read_at',null),
    ]);
    return items.error || unread.error ? json({error:'failed'},503) : json({items:items.data,unread:unread.count??0});
  }
  const id=params.get('id') ?? '';
  if (scope==='profile') {
    if (!isProjectId(id)) return json({error:'missing'},404);
    const [profile,posts,responses,age]=await Promise.all([
      client.from('builder_profiles').select('*').eq('id',id).maybeSingle(),
      client.from('feed_posts').select('id',{count:'exact',head:true}).eq('author_id',id),
      client.from('feed_comments').select('id',{count:'exact',head:true}).eq('author_id',id),
      id===user.id ? client.from('builder_profile_private').select('age,pin').eq('id',id).maybeSingle() : Promise.resolve(null),
    ]);
    if (profile.error || posts.error || responses.error || age?.error) return json({error:'failed'},503);
    if (!profile.data && id!==user.id) return json({error:'missing'},404);
    return json({profile:profile.data ? {...profile.data,pin:age?.data?.pin??null} : null,posts:posts.count??0,responses:responses.count??0,age:age?.data?.age});
  }
  if (scope==='detail') {
    if (!isProjectId(id)) return json({error:'missing'},404);
    const page=Math.min(5000,Math.max(0,Number.parseInt(params.get('page')??'0',10)||0));
    const post=await client.from('feed_cards').select('*').eq('id',id).maybeSingle();
    if (post.error) return databaseError(post.error);
    if (!post.data) return json({error:'missing'},404);
    const [media,comments,interests,phones]=await Promise.all([
      client.from('feed_media').select('path,name,mime').eq('post_id',id),
      client.from('feed_comments').select('id,body,author_id,created_at,builder_profiles(name)').eq('post_id',id).order('created_at').order('id').range(page*20,page*20+20),
      client.from('feed_interests').select('id,message,quote,preferred_time,sender_id,owner_reply,created_at,sender:builder_profiles!feed_interests_sender_id_fkey(name)').eq('post_id',id).order('created_at',{ascending:false}).order('id').range(page*20,page*20+20),
      client.rpc('feed_phones',{post:id}),
    ]);
    if (media.error || comments.error || interests.error || phones.error) return json({error:'failed'},503);
    const shared=new Map((phones.data??[]).map((r:{interest_id:string;phone:string})=>[r.interest_id,r.phone]));
    return json({post:{...post.data,media:media.data},comments:comments.data.slice(0,20),hasComments:comments.data.length>20,
      interests:interests.data.slice(0,20).map(item=>({...item,phone:shared.get(item.id)})),hasInterests:interests.data.length>20});
  }
  const filters=Object.fromEntries(['category','kind','role','status','place','search','view','author','sort'].map(k=>[k,(params.get(k)??'').trim().slice(0,100)]));
  const offset=Math.min(100000,Math.max(0,Number.parseInt(params.get('offset')??'0',10)||0));
  const [cards,profile,location]=await Promise.all([
    client.rpc('community_list',{filters:{...filters,offset}}),
    client.from('builder_profiles').select('id,city').eq('id',user.id).maybeSingle(),
    client.from('builder_profile_private').select('pin').eq('id',user.id).maybeSingle(),
  ]);
  if (cards.error || profile.error || location.error) return json({error:'failed'},503);
  const selected=cards.data.slice(0,15);
  const media=selected.length===0 ? {data:[],error:null} : await client.from('feed_media').select('path,name,mime,post_id').in('post_id',selected.map((row:{id:string})=>row.id));
  if (media.error) return json({error:'failed'},503);
  return json({user:{id:user.id,canPublish:canPublish(user),verified:Boolean(user.phone&&user.phone_confirmed_at),profile:profile.data ? {...profile.data,pin:location.data?.pin??null} : null},more:cards.data.length>15,
    posts:selected.map((row:{id:string})=>({...row,media:media.data.filter(item=>item.post_id===row.id)}))});
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site')==='cross-site') return json({error:'auth'},403);
  const client=await createClient();
  const {data:{user}}=await client.auth.getUser();
  if (!user) return json({error:'auth'},401);
  if (Number(request.headers.get('content-length'))>24000) return json({error:'invalid'},400);
  const raw=await request.text();
  if (raw.length>24000) return json({error:'invalid'},400);
  let input;
  try { input=JSON.parse(raw); } catch { return json({error:'invalid'},400); }
  const op=input?.op;
  const payload=input?.payload;
  if (typeof op!=='string' || !payload || typeof payload!=='object') return json({error:'invalid'},400);
  if (Object.hasOwn(mutations,op)) {
    const parsed=mutations[op as keyof typeof mutations].safeParse(payload);
    if (!parsed.success) return json({error:'invalid'},400);
    const {data,error}=await client.rpc('community_write',{op,payload:parsed.data});
    return error ? databaseError(error) : json({id:data});
  }
  if (!['reserve_file','verify_file'].includes(op)) return json({error:'invalid'},400);
  if (!canPublish(user)) return json({error:'phone'},403);
  const admin=adminClient();
  if (!admin) return json({error:'failed'},503);
  const storage=admin.storage.from(mediaBucket);
  if (op==='reserve_file') {
    const {name,mime,bytes}=payload;
    if (typeof name!=='string' || name.length>160 || typeof mime!=='string' || !checkMedia(name,mime,bytes)) return json({error:'media'},400);
    const {error:limited}=await client.rpc('community_write',{op:'upload',payload:{}});
    if (limited) return databaseError(limited);
    const path=user.id+'/'+randomUUID()+'.'+name.split('.').pop()?.toLowerCase();
    const {error}=await admin.from('feed_uploads').insert({path,owner_id:user.id,name,mime,bytes});
    if (error) return json({error:'failed'},503);
    const signed=await storage.createSignedUploadUrl(path,{upsert:false});
    return signed.data ? json({path,url:signed.data.signedUrl}) : json({error:'failed'},503);
  }
  const path=payload.path;
  if (typeof path!=='string' || !reservedPath.test(path)) return json({error:'media'},400);
  const {data:reserved}=await admin.from('feed_uploads').select('*').eq('path',path).eq('owner_id',user.id).maybeSingle();
  if (!reserved) return json({error:'missing'},404);
  if (reserved.verified) return json({path,name:reserved.name,mime:reserved.mime});
  const [stored,signed]=await Promise.all([storage.info(path),storage.createSignedUrl(path,60)]);
  if (!stored.data || !signed.data) return json({error:'media'},400);
  const metadata=stored.data.metadata as {size?:number;mimetype?:string}|undefined;
  if ((stored.data.size??metadata?.size)!==reserved.bytes || (stored.data.contentType??metadata?.mimetype)!==reserved.mime) return json({error:'media'},400);
  let signature: Buffer;
  try {
    const sample=await fetch(signed.data.signedUrl,{headers:{Range:'bytes=0-127'},cache:'no-store',signal:AbortSignal.timeout(12000)});
    const reader=sample.body?.getReader();
    if (!sample.ok || !reader) return json({error:'media'},400);
    const first=await reader.read();
    await reader.cancel();
    signature=Buffer.from(first.value?.subarray(0,128)??[]);
  } catch { return json({error:'failed'},503); }
  if (!matchesMedia(signature,reserved.mime)) return json({error:'media'},400);
  const {error}=await admin.from('feed_uploads').update({verified:true}).eq('path',path).eq('owner_id',user.id);
  return error ? json({error:'failed'},503) : json({path,name:reserved.name,mime:reserved.mime});
}
