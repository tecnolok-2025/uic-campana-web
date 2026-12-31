import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('monitor consulta al hacerse visible, limita frecuencia y limpia eventos al cerrar',async()=>{
 const elements=new Map(),listeners=new Map();let now=1000000,calls=0,intersection,disconnected=false;
 const element=id=>{if(!elements.has(id))elements.set(id,{addEventListener(){},removeAttribute(){}});return elements.get(id)};
 const document={hidden:false,getElementById:element,addEventListener:(type,f)=>listeners.set(type,f),removeEventListener:(type,f)=>{if(listeners.get(type)===f)listeners.delete(type)}};
 const script=html.slice(html.indexOf('function attachSocialGallery(){'),html.indexOf('function home(',html.indexOf('function attachSocialGallery(){')));
 const context=vm.createContext({document,AbortController,AbortSignal,IntersectionObserver:class{constructor(cb){intersection=cb}observe(){}disconnect(){disconnected=true}},location:{protocol:'https:'},Date:{now:()=>now},stopSocialGallery(){},socialController:null,timeoutSignal(){return new AbortController().signal},fetch:async()=>{calls++;return {ok:true,json:async()=>({status:'pending'})}},setInterval(){throw Error('No debe existir polling')},e:x=>x,date:x=>x,short:x=>x});
 vm.runInContext(script+'\nattachSocialGallery();',context);
 const tick=()=>new Promise(r=>setImmediate(r));
 assert.equal(calls,0);
 listeners.get('pointermove')({isTrusted:true});await tick();assert.equal(calls,0);
 document.hidden=true;intersection([{isIntersecting:true}]);await tick();assert.equal(calls,0);
 document.hidden=false;listeners.get('visibilitychange')();await tick();assert.equal(calls,1);
 listeners.get('keydown')({isTrusted:true});await tick();assert.equal(calls,1);
 now+=300001;await tick();assert.equal(calls,1);
 listeners.get('scroll')({isTrusted:true});await tick();assert.equal(calls,2);
 element('social-refresh').onclick();await tick();assert.equal(calls,3);
 context.socialController.destroy();assert.equal(listeners.size,0);assert.equal(disconnected,true);
});
test('revision unificada, título PyME y nuevo acceso sin URL antigua',()=>{
 assert.match(html,/Nuestra historia, nuestra industria, nuestras pymes/);
 assert.match(html,/"url":"\/acceso-wce","action":"Acceder a UIC CE Universal"/);
 assert.doesNotMatch(html,/"url":"https:\/\/uic-comunicaciones\.onrender\.com\//);
 assert.equal((html.match(/V0\.3\.3/g)||[]).length,2);
 const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8');assert.doesNotMatch(server,/setInterval\(/);
});

test('UIC COM no duplica Inicio en ningún menú, pero su monitor permanece',()=>{
 const layout=html.slice(html.indexOf('<body'),html.indexOf('<script id="catalog"'));
 assert.doesNotMatch(layout,/data-nav="uic-com"|href="#\/uic-com"/);
 assert.match(layout,/data-nav="" href="#\/">Inicio/);
 assert.match(html,/\.mobile-dock\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(html,/id="social-gallery"/);
 assert.match(html,/mode==='uic-com'/);
});
