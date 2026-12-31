import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContact,validateContact,institutionText} from '../contact.mjs';
const env={UIC_MAIL_RELAY_TOKEN:'x'.repeat(48),UIC_PUBLIC_ORIGINS:'https://uic.example.org'};
const base={kind:'membership',name:'Persona de prueba',email:'solicitante@example.org',phone:'123456',company:'Empresa de prueba',message:'Consulta de prueba',consent:true,requestId:'12345678-1234-4234-8234-1234567890ab',captchaToken:'valid',honeypot:'',purpose:'Solicitud de alta como socio',cuit:'30-12345678-9',website:'https://example.org',companyphone:'123456',address:'Calle ficticia 1',city:'Campana',province:'Buenos Aires',sector:'Industria y minería',size:'Micro',subscribe:false,activities:[{area:'logistica',selected:['Servicios de transporte']},{area:'servicios',selected:['Servicios de ingeniería','Otra actividad'],other:'Diseño técnico'},{area:'fabricacion',selected:['Fabricación de equipos']}],files:[]};
const origin='https://uic.example.org';
function setup(options={}){
 let now=1000000;const calls=[];
 const fetcher=async(url,request)=>{
  calls.push({url,request});
  assert.equal(url,'https://beneficios-uic.onrender.com/api/uic-web-mail/v1');
  assert.equal(request.headers.Authorization,'Bearer '+env.UIC_MAIL_RELAY_TOKEN);
  const p=JSON.parse(request.body);
  return options.reject?Response.json({ok:false},{status:502}):Response.json({ok:true,reference:p.reference});
 };
 const c=createContact({env:{...env,...options.env},fetcher,clock:()=>now});
 const submit=(raw=base,source=origin)=>{const t=c.config().formToken;now+=2000;return c.submit({...raw,formToken:t},source)};
 return {c,calls,submit,advance:ms=>{now+=ms}};
}
test('contacto deshabilitado sin credenciales',async()=>{
 const x=setup({env:{UIC_MAIL_RELAY_TOKEN:''}});assert.deepEqual(x.c.config(),{enabled:false});
 await assert.rejects(()=>x.submit(),/no fue habilitado/);assert.equal(x.calls.length,0);
});
test('catálogo de tres áreas idéntico para web y validación',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const client=JSON.parse(html.match(/<script id="membership-catalog" type="application\/json">(.*?)<\/script>/s)[1]);
 const server=JSON.parse(readFileSync(new URL('../membership-catalog.json',import.meta.url),'utf8'));
 assert.deepEqual(client,server);assert.deepEqual(server.areas.map(x=>x.id),['logistica','servicios','fabricacion']);
 assert.ok(server.areas.every(x=>x.items.includes('Otra actividad')));
 const f=validateContact(base),body=institutionText(f);assert.match(body,/Logística: Servicios de transporte/);assert.match(body,/Servicios: Servicios de ingeniería, Otra actividad — Diseño técnico/);assert.match(body,/Fabricación: Fabricación de equipos/);
});
test('actividad alternativa, CUIT, consentimiento y actividad principal obligatorios',()=>{
 for(const changes of [{activities:[{area:'servicios',selected:['Otra actividad'],other:''}]},{activities:[]},{cuit:'123'},{consent:false},{email:'foo@example.org\nBCC:foo@bad.com'},{sector:'Otro',sectorOther:''}]){
  assert.throws(()=>validateContact({...base,...changes}));
 }
});
test('envío exclusivo a relay Render, PDF y datos de gestión',async()=>{
 const x=setup(),pdf=Buffer.from('%PDF-1.4\n% prueba\n%%EOF').toString('base64');
 const result=await x.submit({...base,files:[{kind:'inscripcion',content:pdf}]});
 assert.equal(result.ok,true);assert.equal(x.calls.length,1);
 const data=JSON.parse(x.calls[0].request.body);
 assert.equal(data.replyTo,base.email);assert.equal(data.attachments.length,1);assert.match(data.text,/30-12345678-9/);
 assert.equal(data.to,undefined);assert.equal(data.from,undefined);assert.ok(!JSON.stringify(result).includes(env.UIC_MAIL_RELAY_TOKEN));
});
test('origen no autorizado, token incorrecto, demasiado rápido o vencido',async()=>{
 const x=setup();
 await assert.rejects(()=>x.submit(base,'https://otro.example.org'),/Origen/);
 await assert.rejects(()=>x.c.submit({...base,formToken:'fake'},origin),/inválida/);
 const token=x.c.config().formToken;
 await assert.rejects(()=>x.c.submit({...base,formToken:token},origin),/demasiado rápida/);
 x.advance(7200001);await assert.rejects(()=>x.c.submit({...base,formToken:token},origin),/vencida/);assert.equal(x.calls.length,0);
});
test('token no puede utilizarse con otra referencia',async()=>{
 const x=setup(),t=x.c.config().formToken;x.advance(2000);
 await x.c.submit({...base,formToken:t},origin);
 await assert.rejects(()=>x.c.submit({...base,formToken:t,requestId:'12345678-1234-4234-8234-1234567890aa'},origin),/otra solicitud/);
});
test('error de relay no declara recepción',async()=>{
 const x=setup({reject:true});await assert.rejects(()=>x.submit(),/No se pudo confirmar/);
});
test('solo PDF reconocido y límites de frecuencia',async()=>{
 assert.throws(()=>validateContact({...base,files:[{kind:'inscripcion',content:Buffer.from('archivo no PDF').toString('base64')}]}));
 assert.throws(()=>validateContact({...base,files:[{kind:'debito',content:'abcde'}]}));
 const x=setup();
 for(let i=0;i<3;i++)await x.submit({...base,requestId:'12345678-1234-4234-8234-1234567890a'+i});
 await assert.rejects(()=>x.submit(),/límite temporal/);
});
test('consulta general, protección honeypot y parada explícita',async()=>{
 const x=setup();
 await x.submit({kind:'contact',name:'Prueba',email:'solicitante@example.org',company:'',phone:'',message:'Consulta',requestId:base.requestId,consent:true,files:[]});
 assert.equal(JSON.parse(x.calls[0].request.body).kind,'contact');
 assert.throws(()=>validateContact({...base,honeypot:'robot'}));
 assert.deepEqual(setup({env:{UIC_FORMS_ENABLED:'false'}}).c.config(),{enabled:false});
});
