const GRAPH_HOSTS={facebook:'https://graph.facebook.com',instagram:'https://graph.instagram.com'};
const safeUrl=(x)=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.searchParams.has('access_token')?u.href:''}catch{return ''}};
const permalink=x=>{try{const u=new URL(x);return u.protocol==='https:'&&['instagram.com','www.instagram.com'].includes(u.hostname)&&/^\/(p|reel|tv)\//.test(u.pathname)?u.origin+u.pathname:''}catch{return ''}};
const toDate=x=>{const t=Date.parse(x);if(!Number.isFinite(t))return '';return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t))};
const cleanMedia=x=>({id:String(x.id||''),type:x.media_type||'IMAGE',imageUrl:safeUrl(x.media_type==='VIDEO'?x.thumbnail_url:x.media_url)});
export function normalizeMedia(x){
 const date=toDate(x.timestamp), link=permalink(x.permalink);
 if(!x.id||!date||!link)return null;
 const media=(x.children?.data||[]).map(cleanMedia).filter(i=>i.imageUrl);
 if(!media.length){const m=cleanMedia(x);if(m.imageUrl)media.push(m)}
 const caption=String(x.caption||'');
 return {id:String(x.id),timestamp:x.timestamp,date,dateKind:'Publicado en Instagram',title:caption.split(/\r?\n/).find(t=>t.trim())?.trim().slice(0,160)||'Publicación de la UIC',subtitle:({VIDEO:'Reel de Instagram',CAROUSEL_ALBUM:'Galería de Instagram',IMAGE:'Fotografía de Instagram'})[x.media_type]||'Publicación de Instagram',caption,imageUrl:media[0]?.imageUrl||'',imageLabel:'Vista de Instagram · contenido original',media,links:[{label:'Ver publicación original',url:link}]};
}

const FIELDS='id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children.limit(100){id,media_type,media_url,thumbnail_url}';
class SyncError extends Error {
 constructor(kind){super(kind);this.kind=kind;}
}
export function createInstagram({env=process.env,fetcher=fetch,clock=Date.now,logger=console}={}){
 const version=env.IG_API_VERSION||'v26.0';
 const mode=String(env.IG_AUTH_MODE||'facebook').trim().toLowerCase();
 const GRAPH=GRAPH_HOSTS[mode];
 const expected=String(env.IG_EXPECTED_USERNAME||'uic_campana').toLowerCase();
 const id=String(env.IG_USER_ID||'').trim();
 const token=String(env.IG_ACCESS_TOKEN||'').trim();
 const ttl=Math.min(3600000,Math.max(60000,Number(env.IG_CACHE_SECONDS||300)*1000||300000));
 let cache=null,inflight=null,lastFailure=null,failureAt=null;
 const unavailable=(message)=>({status:'unavailable',items:[],message});
 async function graph(path,params){
  const url=new URL(GRAPH+'/'+version+'/'+path);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
  // No credentials in paths, logs, responses, or browser requests.
  let r;
  try{
   r=await fetcher(url,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(20000)});
  }catch{throw new SyncError('transient')}
  let data;try{data=await r.json()}catch{throw new SyncError(r.status===401||r.status===403?'authorization':'transient')}
  if(!r.ok||data.error){
   const code=Number(data.error?.code);
   throw new SyncError(r.status===401||r.status===403||[10,102,190,200,2500].includes(code)?'authorization':'transient');
  }
  return data;
 }
 function cursorFrom(p,path){
  if(!p.paging?.next)return '';
  let u;try{u=new URL(p.paging.next)}catch{throw new SyncError('transient')}
  if(u.origin!==GRAPH||u.username||u.password||u.pathname!=='/'+version+'/'+path)throw new SyncError('transient');
  const after=u.searchParams.get('after')||p.paging?.cursors?.after;
  if(typeof after!=='string'||!after||after.length>8192||after.includes(token))throw new SyncError('transient');
  return after;
 }
 async function sync(){
  if(!token||(mode==='facebook'&&!id))return {status:'pending',items:[],message:'Falta el acceso de lectura de la cuenta oficial de Instagram.'};
  if(!GRAPH||(id&&!/^\d+$/.test(id))||!/^v\d+\.\d+$/.test(version))throw new SyncError('configuration');
  const user=await graph(mode==='instagram'?'me':id,{fields:mode==='instagram'?'user_id,username,media_count':'id,username,media_count'});
  const accountId=String(mode==='instagram'?(user.user_id||user.id||''):(user.id||''));
  if(String(user.username||'').toLowerCase()!==expected||!/^\d+$/.test(accountId)||(id&&id!==accountId&&!(mode==='instagram'&&id===String(user.id||''))))throw new SyncError('identity');
  const path=accountId+'/media',items=[],seen=new Set(),cursors=new Set();let after='',pages=0,unrecognized=0;
  do{
   if(++pages>200||cursors.has(after))throw new SyncError('transient');
   cursors.add(after);
   const page=await graph(path,{fields:FIELDS,limit:100,...(after?{after}:{})});
   if(!Array.isArray(page.data))throw new SyncError('transient');
   for(const x of page.data){
    const m=normalizeMedia(x);
    if(!m){unrecognized++;continue}
    if(!seen.has(m.id)){items.push(m);seen.add(m.id)}
   }
   after=cursorFrom(page,path);
  }while(after);
  items.sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)||b.id.localeCompare(a.id));
  const total=user.media_count!=null&&Number.isFinite(Number(user.media_count))?Number(user.media_count):null;
  const result={status:'live',account:expected,items,total,syncedAt:new Date(clock()).toISOString(),complete:!unrecognized&&(total===null?null:items.length>=total)};
  // Replace the entire snapshot: additions, edits and removals are reflected.
  cache=result;lastFailure=null;failureAt=null;return result;
 }
 async function get(force=false){
  if(!force&&failureAt!==null&&clock()-failureAt<60000)return lastFailure;
  if(!force&&cache&&clock()-Date.parse(cache.syncedAt)<ttl)return cache;
  if(!inflight)inflight=sync().catch(err=>{
   failureAt=clock();
   const kind=err instanceof SyncError?err.kind:'transient';
   if(kind!=='transient')cache=null;
   logger.warn('UIC COM: sincronización no disponible ('+kind+').');
   lastFailure=cache?{...cache,status:'stale',message:'Última consulta disponible; se reintentará.'}:unavailable(kind==='identity'?'La cuenta autorizada no corresponde a la UIC.':kind==='authorization'?'Meta rechazó la autorización. Revisar permisos y credencial.':kind==='configuration'?'Revisar la configuración de Render.':'No se pudo consultar Instagram. Se reintentará.');
   return lastFailure;
  }).finally(()=>{inflight=null});
  return inflight;
 }
 return {get,refresh:()=>get(true)};
}
