import test from 'node:test';
import assert from 'node:assert/strict';
import {approvedUrl,ceLinks,cePage,handleWce} from '../wce.mjs';
const env={UIC_CE_MOBILE_URL:'https://mobile.example.org/',UIC_CE_WINDOWS_URL:'https://download.example.org/setup.exe'};
test('UIC CE rechaza destinos inseguros y gateway de comunicaciones',()=>{
 for(const url of ['https://uic-comunicaciones.onrender.com/','https://uic-ce-gateway.onrender.com/','http://wce.example.org','https://a:b@wce.example.org','https://wce.example.org/?token=secret','javascript:alert(1)'])assert.equal(approvedUrl(url),'');
 assert.equal(approvedUrl('https://wce.example.org/'),'https://wce.example.org/');
 assert.equal(ceLinks(env).windows,env.UIC_CE_WINDOWS_URL);
 assert.equal(ceLinks({}).windows,'');
 assert.equal(ceLinks({}).mobile,'https://uic-ce-universal.uic-ce.workers.dev/');
 assert.equal(ceLinks({UIC_CE_MOBILE_URL:''}).mobile,'');
});
test('selector de dispositivos conserva ambos accesos y destaca celular',()=>{
 const desktop=cePage(env,'Windows NT'),mobile=cePage(env,'iPhone');
 for(const html of [desktop,mobile]){
  assert.match(html,/href="\/acceso-wce\/windows"/);assert.match(html,/href="\/acceso-wce\/celular"/);
  assert.match(html,/El instalador de Windows no funciona en iPhone ni Android/);
  assert.doesNotMatch(html,/https:\/\/download.example.org/);
 }
 assert.match(mobile,/<body class="mobile">/);
 assert.match(desktop,/<body class="">/);
 const pending=cePage({UIC_CE_MOBILE_URL:''});assert.match(pending,/Acceso pendiente de publicación/);
 assert.doesNotMatch(pending,/href="\/acceso-wce\/windows"/);
});
test('rutas UIC CE sirven HTML y redirigen solo a la opción elegida',()=>{
 let status,headers,body;const res={writeHead(s,h){status=s;headers=h},end(x){body=x}};
 const req={method:'GET',headers:{'user-agent':'Android'}};
 handleWce(req,res,env);assert.equal(status,200);assert.match(body,/UIC CE Universal/);
 handleWce(req,res,env,'/acceso-wce/celular');assert.equal(status,302);assert.equal(headers.Location,env.UIC_CE_MOBILE_URL);
 handleWce(req,res,env,'/acceso-wce/windows');assert.equal(status,302);assert.equal(headers.Location,env.UIC_CE_WINDOWS_URL);
 handleWce(req,res,{},'/acceso-wce/windows');assert.equal(status,503);assert.match(body,/Acceso pendiente/);
 handleWce({...req,method:'HEAD'},res,env);assert.equal(body,'');
});
