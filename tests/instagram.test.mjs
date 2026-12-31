import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createInstagram} from '../instagram.mjs';
const env={IG_USER_ID:'123456',IG_ACCESS_TOKEN:'secret-test-value',IG_API_VERSION:'v26.0'};
const posts=Array.from({length:416},(_,i)=>({id:String(i+1),timestamp:new Date(Date.UTC(2020,0,i+1)).toISOString(),permalink:'https://www.instagram.com/p/post'+i+'/',caption:'Texto '+i,media_type:'IMAGE',media_url:'https://cdn.example.com/photo'+i+'.jpg'}));
const logger={warn(){}};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
function mock(initial=posts){
 let items=[...initial],fault='',calls=0;
 return {setItems:x=>items=x,setFault:x=>fault=x,get calls(){return calls},fetcher:async(u,options)=>{
  calls++;assert.equal(u.origin,'https://graph.facebook.com');assert.equal(options.method,'GET');assert.equal(options.headers.Authorization,'Bearer '+env.IG_ACCESS_TOKEN);assert.equal(u.searchParams.has('access_token'),false);assert.equal(options.redirect,'error');
  if(fault==='revoked')return json({error:{code:190,message:env.IG_ACCESS_TOKEN}},400);
  if(fault==='network')throw Error('timeout');
  if(u.pathname==='/v26.0/123456')return json({id:'123456',username:fault==='wrong'?'otra_cuenta':'uic_campana',media_count:items.length});
  assert.equal(u.pathname,'/v26.0/123456/media');
  const offset=Number(u.searchParams.get('after')||0),data=items.slice(offset,offset+100);
  return json({data,paging:offset+100<items.length?{next:(fault==='malicious'?'https://malicious.example':'https://graph.facebook.com')+'/v26.0/123456/media?after='+(offset+100)+'&access_token='+env.IG_ACCESS_TOKEN}:undefined});
 }};
}
test('pending sin credenciales; no consultas',async()=>{
 const c=createInstagram({env:{},fetcher:()=>{throw Error('no debería consultar')},logger});assert.equal((await c.get()).status,'pending');
});
test('416 publicaciones, cinco páginas, caché y reemplazo para altas, bajas y cambios',async()=>{
 const m=mock(),c=createInstagram({env,fetcher:m.fetcher,logger});const first=await c.get();
 assert.equal(first.status,'live');assert.equal(first.items.length,416);assert.equal(first.complete,true);assert.equal(first.items[0].id,'416');assert.equal(m.calls,6);assert.equal(JSON.stringify(first).includes(env.IG_ACCESS_TOKEN),false);
 await c.get();assert.equal(m.calls,6);
 const changed={...posts[0],caption:'Editado'},added={...posts.at(-1),id:'999',timestamp:'2026-12-29T12:00:00Z',caption:'Nueva'};
 m.setItems([changed,...posts.slice(2),added]);
 const next=await c.refresh();assert.equal(next.items.length,416);assert.equal(next.items[0].id,'999');assert.equal(next.items.find(x=>x.id==='1').caption,'Editado');assert.ok(!next.items.some(x=>x.id==='2'));
});
test('error temporal conserva última consulta; revocación elimina caché',async()=>{
 const m=mock(),c=createInstagram({env,fetcher:m.fetcher,logger});await c.get();
 m.setFault('network');assert.equal((await c.refresh()).status,'stale');
 m.setFault('revoked');const result=await c.refresh();assert.equal(result.status,'unavailable');assert.equal(result.items.length,0);assert.equal(JSON.stringify(result).includes(env.IG_ACCESS_TOKEN),false);
});
test('cuenta incorrecta bloqueada; enlaces de paginación externos no son consultados',async()=>{
 for(const fault of ['wrong','malicious']){
  const m=mock();m.setFault(fault);const c=createInstagram({env,fetcher:m.fetcher,logger});assert.equal((await c.get()).status,'unavailable');assert.ok(m.calls<=2);
 }
});
test('carrusel, portada de reel, título y enlace original',async()=>{
 const m=mock([{...posts[0],media_type:'CAROUSEL_ALBUM',children:{data:[{id:'a',media_type:'IMAGE',media_url:'https://cdn.example.com/a.jpg'},{id:'b',media_type:'VIDEO',thumbnail_url:'https://cdn.example.com/b.jpg'}]}}]);
 const c=createInstagram({env,fetcher:m.fetcher,logger});const x=(await c.get()).items[0];assert.equal(x.media.length,2);assert.equal(x.media[1].type,'VIDEO');assert.equal(x.media[1].imageUrl,'https://cdn.example.com/b.jpg');assert.equal(x.links[0].url,posts[0].permalink);
});
test('Instagram Login directo descubre la cuenta por token sin ID de Facebook',async()=>{
 const requests=[];
 const c=createInstagram({env:{IG_AUTH_MODE:'instagram',IG_ACCESS_TOKEN:'secret-instagram-token',IG_EXPECTED_USERNAME:'uic_campana'},logger,fetcher:async(u,opts)=>{
  requests.push(u.pathname);assert.equal(u.origin,'https://graph.instagram.com');assert.equal(opts.headers.Authorization,'Bearer secret-instagram-token');assert.equal(u.searchParams.has('access_token'),false);
  if(u.pathname.endsWith('/me'))return json({id:'333',user_id:'222',username:'uic_campana',media_count:2});
  assert.equal(u.pathname,'/v26.0/222/media');
  return u.searchParams.has('after')?json({data:[posts[1]]}):json({data:[posts[0]],paging:{next:'https://graph.instagram.com/v26.0/222/media?after=next&access_token=secret-instagram-token'}});
 }});
 const r=await c.get();assert.equal(r.status,'live');assert.equal(r.complete,true);assert.equal(r.items[0].id,'2');assert.equal(requests.length,3);assert.doesNotMatch(JSON.stringify(r),/secret-instagram-token/);
});
test('Instagram Login directo rechaza otra cuenta sin descargar publicaciones',async()=>{
 let calls=0;const c=createInstagram({env:{IG_AUTH_MODE:'instagram',IG_ACCESS_TOKEN:'secret-test'},logger,fetcher:async()=>{calls++;return json({user_id:'222',username:'otra_cuenta'})}});
 assert.equal((await c.get()).status,'unavailable');assert.equal(calls,1);
});
