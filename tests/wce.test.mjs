import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {approvedUrl,ceLinks,cePage,handleWce} from '../wce.mjs';
const env={UIC_CE_MOBILE_URL:'https://mobile.example.org/',UIC_CE_WINDOWS_URL:'https://download.example.org/setup.exe'};
test('UIC CE rechaza destinos inseguros y gateway de comunicaciones',()=>{
 for(const url of ['https://uic-comunicaciones.onrender.com/','https://uic-ce-gateway.onrender.com/','http://wce.example.org','https://a:b@wce.example.org','https://wce.example.org/?token=secret','javascript:alert(1)'])assert.equal(approvedUrl(url),'');
 assert.deepEqual(ceLinks(env),{mobile:env.UIC_CE_MOBILE_URL});
 assert.equal(ceLinks({}).mobile,'https://uic-ce-universal.uic-ce.workers.dev/');
 assert.equal(ceLinks({UIC_CE_MOBILE_URL:''}).mobile,'');
});
test('una única pantalla y enlaces históricos hacia Universal',()=>{
 let status,headers,body;const res={writeHead(s,h){status=s;headers=h},end(x){body=x}};
 for(const agent of ['Android','Windows NT','iPhone']){
  handleWce({method:'GET',headers:{'user-agent':agent}},res,env);
  assert.equal(status,200);assert.match(body,/Acceder a UIC CE Universal/);
  assert.doesNotMatch(body,/Descargar para Windows|setup\.exe/);
  assert.match(body,/María José Godoy/);assert.match(body,/UICREQ1/);assert.match(body,/UICLIC1/);
  const js=body.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(headers['Content-Security-Policy'].includes(createHash('sha256').update(js).digest('base64')));
  for(const path of ['/acceso-wce/celular','/acceso-wce/windows']){
   handleWce({method:'GET',headers:{'user-agent':agent}},res,env,path);
   assert.equal(status,302);assert.equal(headers.Location,env.UIC_CE_MOBILE_URL);
  }
 }
 handleWce({method:'GET'},res,{UIC_CE_MOBILE_URL:''});assert.equal(status,503);assert.doesNotMatch(body,/href="\/acceso-wce\/celular"/);
 handleWce({method:'HEAD'},res,env);assert.equal(body,'');
});
test('mensaje editable se copia y se incorpora a enlace WhatsApp sin envío automático',async()=>{
 const js=cePage(env).match(/<script>([\s\S]*?)<\/script>/)[1];
 const elements=Object.fromEntries(['request-message','send-request','copy-status','copy-request'].map(id=>[id,{value:'Hola Majo. UICREQ1.abc',addEventListener(event,fn){this[event]=fn}}]));
 let copied='';
 vm.runInNewContext(js,{document:{getElementById:id=>elements[id]},navigator:{clipboard:{writeText:async s=>{copied=s}}},encodeURIComponent});
 const field=elements['request-message'];field.value='Hola Majo. UICREQ1.nuevo';field.input();
 assert.equal(elements['send-request'].href,'https://wa.me/5493489650104?text='+encodeURIComponent(field.value));
 await elements['copy-request'].click();assert.equal(copied,field.value);
});
