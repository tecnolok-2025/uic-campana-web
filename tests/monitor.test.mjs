import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const markup=html.slice(html.indexOf('function socialGallery(){'),html.indexOf('function attachSocialGallery(){'));
test('monitor integrado sin enlaces externos, descripción debajo de la imagen y navegación',()=>{
 const ctx=vm.createContext({});vm.runInContext(markup+';globalThis.markup=socialGallery()',ctx);
 assert.doesNotMatch(ctx.markup,/<a\b|Ver UIC COM|Abrir Instagram oficial/);
 assert.ok(ctx.markup.indexOf('id="social-image"')<ctx.markup.indexOf('id="social-caption"'));
 assert.match(ctx.markup,/id="social-prev"/);assert.match(ctx.markup,/id="social-next"/);
 assert.match(html,/\.social-caption\{max-height:176px;min-height:45px;overflow-y:auto/);
 assert.match(html,/mode==='uic-com'\)\{M\.innerHTML=home\(/);
});
test('primera consulta posiciona última publicación, flechas y texto se reinician',async()=>{
 const elements=new Map();let intersection,requests=0;
 const element=id=>{if(!elements.has(id))elements.set(id,{addEventListener(){},removeAttribute(){},scrollTop:0});return elements.get(id)};
 const document={hidden:false,getElementById:element,addEventListener(){},removeEventListener(){}};
 const posts=[{id:'1',timestamp:'2026-12-01T12:00:00Z',date:'2026-12-01',caption:'Anterior',media:[{imageUrl:'https://example.com/1.png'},{imageUrl:'https://example.com/2.png'}]},{id:'2',timestamp:'2026-12-02T12:00:00Z',date:'2026-12-02',caption:'Última',media:[{imageUrl:'https://example.com/3.png'}]}];
 const code=html.slice(html.indexOf('function attachSocialGallery(){'),html.indexOf('function home(',html.indexOf('function attachSocialGallery(){')));
 const context=vm.createContext({document,location:{protocol:'https:'},AbortController,AbortSignal,IntersectionObserver:class{constructor(cb){intersection=cb}observe(){}disconnect(){}},stopSocialGallery(){},socialController:null,timeoutSignal:()=>new AbortController().signal,date:x=>x,fetch:async()=>{requests++;return {ok:true,json:async()=>({status:'live',items:posts})}}});
 vm.runInContext(code+';attachSocialGallery()',context);assert.equal(requests,0);
 intersection([{isIntersecting:true}]);await new Promise(r=>setImmediate(r));
 assert.equal(element('social-caption').textContent,'Última');assert.equal(element('social-prev').disabled,true);
 const click={preventDefault(){},stopPropagation(){}};element('social-caption').scrollTop=100;element('social-next').onclick(click);
 assert.equal(element('social-caption').textContent,'Anterior');assert.equal(element('social-caption').scrollTop,0);assert.equal(element('social-image').src,'https://example.com/1.png');assert.equal(element('social-media-controls').hidden,false);
 element('social-image-next').onclick(click);assert.equal(element('social-image').src,'https://example.com/2.png');
 element('social-prev').onclick(click);assert.equal(element('social-caption').textContent,'Última');assert.equal(element('social-image').src,'https://example.com/3.png');assert.equal(requests,1);
});
