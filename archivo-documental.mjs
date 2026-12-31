import {readFileSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {Readable} from 'node:stream';

const catalog=JSON.parse(readFileSync(new URL('./archivo-documental/catalogo.json',import.meta.url),'utf8'));
const isRepo=v=>/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v);
const isTag=v=>/^[A-Za-z0-9_.-]{1,100}$/.test(v);
const allowedAssetHosts=new Set(['release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com','github-production-release-asset-2e65be.s3.amazonaws.com']);
const deny=(res,code,message,headers={})=>{
 res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...headers});res.end(message);
};
function rangeHeader(raw,size){
 if(!raw)return null;
 const m=/^bytes=(\d*)-(\d*)$/.exec(raw);
 if(!m||(!m[1]&&!m[2]))return false;
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return false;
 return 'bytes='+start+'-'+end;
}
export function createArchive({env=process.env,fetcher=fetch,clock=Date.now,documents=catalog.documentos,consultas=[]}={}){
 const repo=String(env.UIC_ARCHIVE_REPO||catalog.repo),tag=String(env.UIC_ARCHIVE_TAG||catalog.tag),token=String(env.UIC_ARCHIVE_GITHUB_TOKEN||'').trim();
 const enabled=isRepo(repo)&&isTag(tag)&&!!token;
 const endpoints='https://api.github.com/repos/'+repo+'/releases';
 const docs=new Map(documents.map(x=>[x.id,x]));
 let current=new Map(),last=0,started=false,pending=null,status=enabled?'pending':'disabled',activeDownloads=0;
 const apiHeaders=accept=>({Accept:accept,Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2026-03-10','User-Agent':'UIC-Web-Documental'});
 async function api(url){
  const r=await fetcher(url,{headers:apiHeaders('application/vnd.github+json'),redirect:'error',signal:AbortSignal.timeout(18000)});
  if(!r.ok)throw Object.assign(new Error('No se pudo consultar el archivo'),{status:r.status});
  return r.json();
 }
 async function refresh(){
  if(!enabled)return current;
  if(started&&clock()-last<60000)return current;
  if(pending)return pending;
  pending=(async()=>{
   try{
    const release=await api(endpoints+'/tags/'+encodeURIComponent(tag));
    if(!Number.isSafeInteger(release.id)||release.draft||release.tag_name!==tag)throw Error('Release no publicada');
    const assets=[];
    for(let page=1;page<=10;page++){
     const batch=await api(endpoints+'/'+release.id+'/assets?per_page=100&page='+page);
     if(!Array.isArray(batch))throw Error('Respuesta inválida');
     assets.push(...batch);if(batch.length<100)break;
    }
    const names=new Map(assets.filter(a=>a.state==='uploaded'&&Number.isSafeInteger(a.id)).map(a=>[a.name,a]));
    const matched=new Map();
    for(const d of documents){
     if(d.estado!=='recuperado')continue;
     const a=names.get(d.asset);
     if(a&&a.size===d.bytes&&a.digest==='sha256:'+d.sha256)matched.set(d.id,a.id);
    }
    current=matched;status='ready';
   }catch{current=new Map();status='unavailable'}
   finally{started=true;last=clock();pending=null}
   return current;
  })();
  return pending;
 }
 function buildStatus(){
  return {status,local:documents.filter(d=>d.estado==='local_previo').length,available:[...current.keys()],verified:documents.filter(d=>d.estado==='recuperado').length,missing:documents.filter(d=>d.estado==='pendiente').length,consultas};
 }
 async function download(req,res,id){
  await refresh();
  const doc=docs.get(id),asset=current.get(id);
  if(!doc||!asset){deny(res,404,'El original no está disponible en el archivo institucional.');return}
  const range=rangeHeader(req.headers.range,doc.bytes);
  if(range===false){deny(res,416,'Rango inválido',{'Content-Range':'bytes */'+doc.bytes});return}
  if(req.method==='HEAD'){
   res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':doc.bytes,'Accept-Ranges':'bytes','Cache-Control':'public,max-age=300','X-Content-Type-Options':'nosniff'});res.end();return;
  }
  if(activeDownloads>=5){deny(res,503,'Archivo ocupado. Volvé a intentar en unos segundos.',{'Retry-After':'15'});return}
  activeDownloads++;
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5*60*1000);
  const close=()=>ctl.abort();res.once('close',close);
  try{
   const headers=apiHeaders('application/octet-stream');if(range)headers.Range=range;
   let r=await fetcher(endpoints+'/assets/'+asset,{headers,redirect:'manual',signal:ctl.signal});
   for(let i=0;i<3&&[301,302,303,307,308].includes(r.status);i++){
    const loc=r.headers.get('location');if(!loc)throw Error('Sin destino');
    const url=new URL(loc);
    if(url.protocol!=='https:'||url.username||url.password||!allowedAssetHosts.has(url.hostname))throw Error('Destino no autorizado');
    const follow={};if(range)follow.Range=range;
    await r.body?.cancel();
    r=await fetcher(url.href,{headers:follow,redirect:'manual',signal:ctl.signal});
   }
   if(![200,206].includes(r.status)||!r.body)throw Error('No se pudo leer el documento');
   const contentType=r.headers.get('content-type')||'';
   if(!/^(application\/(pdf|octet-stream)|binary\/octet-stream)(?:;|$)/i.test(contentType))throw Error('Tipo de archivo incorrecto');
   const h={'Content-Type':'application/pdf','Accept-Ranges':'bytes','Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff','Content-Disposition':'inline; filename="UIC-PDF-'+id+'.pdf"'};
   const len=r.headers.get('content-length');
   if(r.status===206){
    const cr=r.headers.get('content-range')||'',m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(cr);
    if(!m||!range||Number(m[3])!==doc.bytes||'bytes='+m[1]+'-'+m[2]!==range||Number(len)!==Number(m[2])-Number(m[1])+1)throw Error('Rango inesperado');
    h['Content-Range']=cr;h['Content-Length']=len;
   }else{
    if(len&&Number(len)!==doc.bytes)throw Error('Longitud inesperada');
    h['Content-Length']=String(doc.bytes);
   }
   res.writeHead(r.status,h);await pipeline(Readable.fromWeb(r.body),res);
  }catch{if(!res.headersSent)deny(res,502,'No se pudo abrir el documento. Reintentá.');else res.destroy()}
  finally{clearTimeout(timer);res.off('close',close);activeDownloads--}
 }
 async function handle(req,res,path){
  if(path==='/api/archivo-documental'){
   if(!['GET','HEAD'].includes(req.method)){deny(res,405,'Método no permitido');return true}
   if(req.method==='GET'&&new URL(req.url,'http://localhost').searchParams.get('local')!=='1')await refresh();
   res.writeHead(200,{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?'':JSON.stringify(buildStatus()));return true;
  }
  const m=/^\/archivo-documental\/([0-9]{3})(?:-original)?\.pdf$/.exec(path);
  if(!m)return false;
  if(!['GET','HEAD'].includes(req.method)){deny(res,405,'Método no permitido');return true}
  await download(req,res,m[1]);return true;
 }
 return {refresh,buildStatus,handle};
}
