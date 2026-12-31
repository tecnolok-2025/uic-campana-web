import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {createArchive} from '../archivo-documental.mjs';
const pdf=Buffer.from('%PDF-1.7\nexample\n%%EOF\n');
const digest=createHash('sha256').update(pdf).digest('hex');
const docs=[
 {id:'001',estado:'local_previo'},
 {id:'070',estado:'recuperado',asset:'UIC-PDF-070.pdf',bytes:pdf.length,sha256:digest},
 {id:'071',estado:'recuperado',asset:'UIC-PDF-071.pdf',bytes:pdf.length,sha256:digest},
 {id:'072',estado:'pendiente'}
];
const env={UIC_ARCHIVE_REPO:'test/repo',UIC_ARCHIVE_TAG:'test-tag',UIC_ARCHIVE_GITHUB_TOKEN:'server-secret'};
const j=x=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}});
const sampleAssets=[{id:100,state:'uploaded',name:'UIC-PDF-070.pdf',size:pdf.length,digest:'sha256:'+digest},{id:101,state:'uploaded',name:'UIC-PDF-071.pdf',size:pdf.length,digest:'sha256:incorrect'}];
function makeFetcher(options={}){
 const seen=[];let revoked=false;
 const fetcher=async(url,opts={})=>{
  seen.push({url:String(url),headers:opts.headers||{}});
  const u=new URL(url);
  if(u.hostname==='api.github.com'){
   assert.equal(opts.headers.Authorization,'Bearer server-secret');
   if(revoked)return new Response('no',{status:403});
   if(u.pathname.endsWith('/tags/test-tag'))return j({id:9,draft:false,tag_name:'test-tag'});
   if(u.pathname.endsWith('/9/assets')){
    if(u.searchParams.get('page')==='1'&&options.paginated)return j(Array.from({length:100},(_,i)=>({id:1000+i,state:'uploaded',name:'irrelevant-'+i,size:1,digest:'sha256:other'})));
    return j(sampleAssets);
   }
   if(u.pathname.endsWith('/assets/100'))return new Response(null,{status:302,headers:{Location:options.badHost?'https://unexpected.invalid/leak':'https://release-assets.githubusercontent.com/signed'}});
  }
  if(u.hostname==='release-assets.githubusercontent.com'){
   assert.equal(opts.headers.Authorization,undefined);
   if(opts.headers.Range){
    const m=/bytes=(\d+)-(\d+)/.exec(opts.headers.Range),a=Number(m[1]),b=Number(m[2]);
    return new Response(pdf.subarray(a,b+1),{status:206,headers:{'Content-Type':'application/octet-stream','Content-Range':`bytes ${a}-${b}/${pdf.length}`,'Content-Length':String(b-a+1)}});
   }
   return new Response(pdf,{headers:{'Content-Type':'application/pdf','Content-Length':String(pdf.length)}});
  }
  throw Error('unexpected request');
 };
 return {seen,fetcher,revoke:()=>{revoked=true}};
}
async function withServer(archive,fn){
 const server=createServer(async(req,res)=>{if(!await archive.handle(req,res,new URL(req.url,'http://localhost').pathname)){res.statusCode=404;res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await fn('http://127.0.0.1:'+server.address().port)}finally{await new Promise(r=>server.close(r))}
}
test('preserva archivos previos sin credenciales, y no consulta GitHub',async()=>{
 let n=0;const a=createArchive({env:{},fetcher:()=>{n++;},documents:docs});
 await a.refresh();assert.equal(n,0);assert.deepEqual(a.buildStatus(),{status:'disabled',local:1,available:[],verified:2,missing:1,consultas:[]});
});
test('paginación de assets y validación exacta de digest y tamaño',async()=>{
 const f=makeFetcher({paginated:true}),a=createArchive({env,fetcher:f.fetcher,documents:docs});await a.refresh();
 assert.deepEqual(a.buildStatus().available,['070']);assert.ok(f.seen.some(x=>x.url.includes('page=2')));
 const size=f.seen.length;await a.refresh();assert.equal(f.seen.length,size);
});
test('proxy PDF y rango; jamás envía token al destino de descarga',async()=>{
 const f=makeFetcher(),a=createArchive({env,fetcher:f.fetcher,documents:docs});
 await withServer(a,async url=>{
  const status=await (await fetch(url+'/api/archivo-documental')).json();assert.deepEqual(status.available,['070']);assert.ok(!JSON.stringify(status).includes('server-secret'));
  const response=await fetch(url+'/archivo-documental/070.pdf');assert.equal(response.status,200);assert.deepEqual(Buffer.from(await response.arrayBuffer()),pdf);
  const range=await fetch(url+'/archivo-documental/070.pdf',{headers:{Range:'bytes=0-4'}});assert.equal(range.status,206);assert.equal(await range.text(),'%PDF-');
  assert.equal((await fetch(url+'/archivo-documental/071.pdf')).status,404);
  assert.equal((await fetch(url+'/archivo-documental/070.pdf',{headers:{Range:'bytes=9999-'}})).status,416);
 });
});
test('rechaza redirect fuera de GitHub y no revela token',async()=>{
 const f=makeFetcher({badHost:true}),a=createArchive({env,fetcher:f.fetcher,documents:docs});
 await withServer(a,async url=>{const r=await fetch(url+'/archivo-documental/070.pdf');assert.equal(r.status,502);assert.ok(!f.seen.some(x=>x.url.includes('unexpected.invalid')))});
});
test('revocación elimina accesos anunciados después de caducar caché',async()=>{
 let now=100;const f=makeFetcher(),a=createArchive({env,fetcher:f.fetcher,clock:()=>now,documents:docs});await a.refresh();assert.deepEqual(a.buildStatus().available,['070']);now+=61000;f.revoke();await a.refresh();assert.deepEqual(a.buildStatus().available,[]);assert.equal(a.buildStatus().status,'unavailable');
});
test('consulta local y HEAD no llaman a GitHub aunque exista credencial',async()=>{
 const m=makeFetcher(),a=createArchive({env,fetcher:m.fetcher,documents:docs,consultas:[{id:'070',tipo:'original',bytes:pdf.length}]});
 await withServer(a,async base=>{
  const data=await (await fetch(base+'/api/archivo-documental?local=1')).json();
  assert.equal(data.consultas.length,1);assert.equal(m.seen.length,0);
  assert.equal((await fetch(base+'/api/archivo-documental',{method:'HEAD'})).status,200);assert.equal(m.seen.length,0);
  await fetch(base+'/api/archivo-documental');assert.ok(m.seen.length>0);
 });
});
