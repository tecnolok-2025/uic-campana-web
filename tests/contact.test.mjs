import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContact,validateContact,institutionText} from '../contact.mjs';
const env={UIC_CONTACT_EMAIL:'socios@example.org',UIC_EMAIL_FROM:'notificaciones@example.org',RESEND_API_KEY:'test-secret-api',UIC_TURNSTILE_SITE_KEY:'test-public-key',UIC_TURNSTILE_SECRET_KEY:'test-captcha-secret',UIC_PUBLIC_ORIGINS:'https://uic.example.org'};
const base={kind:'membership',name:'Persona de prueba',email:'solicitante@example.org',phone:'123456',company:'Empresa de prueba',message:'Consulta de prueba',consent:true,requestId:'12345678-1234-4234-8234-1234567890ab',captchaToken:'valid',honeypot:'',purpose:'Solicitud de alta como socio',cuit:'30-12345678-9',website:'https://example.org',companyphone:'123456',address:'Calle ficticia 1',city:'Campana',province:'Buenos Aires',sector:'Industria y minería',size:'Micro',subscribe:false,activities:[{area:'logistica',selected:['Servicios de transporte']},{area:'servicios',selected:['Servicios de ingeniería','Otra actividad'],other:'Diseño técnico'},{area:'fabricacion',selected:['Fabricación de equipos']}],files:[]};
const origin='https://uic.example.org';
function mock({rejectReceipt=false,badCaptcha=false,rejectUIC=false}={}){
 const calls=[];
 const fetcher=async(url,options)=>{
  calls.push({url,options});
  if(url.includes('siteverify'))return Response.json({success:!badCaptcha,hostname:'uic.example.org',action:'uic_contact'});
  assert.equal(url,'https://api.resend.com/emails');const p=JSON.parse(options.body);
  if((p.to[0]===env.UIC_CONTACT_EMAIL&&rejectUIC)||(p.to[0]===base.email&&rejectReceipt))return Response.json({error:'failed'},{status:500});
  return Response.json({id:'accepted'});
 };
 return {fetcher,calls};
}
test('contacto deshabilitado sin credenciales (ningún envío)',async()=>{
 const m=mock(),contact=createContact({env:{},fetcher:m.fetcher});
 assert.deepEqual(contact.config(),{enabled:false});await assert.rejects(()=>contact.submit(base,origin),/todavía no fue habilitado/);assert.equal(m.calls.length,0);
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
test('envío a UIC, acuse sin PII del formulario o archivos, idempotencia y clave solo backend',async()=>{
 const m=mock(),c=createContact({env,fetcher:m.fetcher});
 assert.deepEqual(c.config(),{enabled:true,siteKey:env.UIC_TURNSTILE_SITE_KEY});
 const pdf=Buffer.from('%PDF-1.4\n% prueba\n%%EOF').toString('base64');
 const result=await c.submit({...base,files:[{kind:'inscripcion',content:pdf}]},origin);
 assert.equal(result.ok,true);assert.equal(result.receipt,true);
 const [verification,uic,receipt]=m.calls;
 assert.equal(verification.options.body.get('secret'),env.UIC_TURNSTILE_SECRET_KEY);
 const data=JSON.parse(uic.options.body),ack=JSON.parse(receipt.options.body);
 assert.deepEqual(data.to,[env.UIC_CONTACT_EMAIL]);assert.equal(data.reply_to,base.email);assert.equal(data.attachments.length,1);assert.match(data.text,/30-12345678-9/);
 assert.deepEqual(ack.to,[base.email]);assert.equal(ack.attachments,undefined);assert.ok(!ack.text.includes(base.cuit));assert.ok(!ack.text.includes(base.company));
 assert.notEqual(uic.options.headers['Idempotency-Key'],receipt.options.headers['Idempotency-Key']);
 assert.ok(!JSON.stringify(result).includes(env.RESEND_API_KEY));
});
test('origen y captcha rechazados; nunca se envían correos',async()=>{
 const m=mock({badCaptcha:true}),c=createContact({env,fetcher:m.fetcher});
 await assert.rejects(()=>c.submit(base,'https://otro.example.org'),/Origen/);assert.equal(m.calls.length,0);
 await assert.rejects(()=>c.submit(base,origin),/Verificación/);assert.equal(m.calls.length,1);
});
test('error institucional no envía acuse y error del acuse no oculta recepción institucional',async()=>{
 let m=mock({rejectUIC:true}),c=createContact({env,fetcher:m.fetcher});
 await assert.rejects(()=>c.submit(base,origin),/No se pudo confirmar/);assert.equal(m.calls.length,2);
 m=mock({rejectReceipt:true});c=createContact({env,fetcher:m.fetcher});
 const result=await c.submit(base,origin);assert.equal(result.ok,true);assert.equal(result.receipt,false);
});
test('solo PDF reconocido y límites de frecuencia',async()=>{
 assert.throws(()=>validateContact({...base,files:[{kind:'inscripcion',content:Buffer.from('archivo no PDF').toString('base64')}]}));
 assert.throws(()=>validateContact({...base,files:[{kind:'debito',content:'abcde'}]}));
 const m=mock(),c=createContact({env,fetcher:m.fetcher});
 for(let i=0;i<3;i++)await c.submit({...base,requestId:'12345678-1234-4234-8234-1234567890a'+i},origin);
 await assert.rejects(()=>c.submit(base,origin),/límite temporal/);
});
test('consulta general y recibo al mismo destino institucional',async()=>{
 const m=mock(),c=createContact({env,fetcher:m.fetcher});
 await c.submit({kind:'contact',name:'Prueba',email:'solicitante@example.org',company:'',phone:'',message:'Consulta',requestId:base.requestId,captchaToken:'valid',consent:true,files:[]},origin);
 const data=JSON.parse(m.calls[1].options.body);assert.deepEqual(data.to,[env.UIC_CONTACT_EMAIL]);assert.match(data.text,/Consulta/);
});
test('destinos separados y parada explícita de formularios',async()=>{
 const m=mock(),c=createContact({env:{...env,UIC_MEMBERSHIP_EMAIL:'altas@example.org'},fetcher:m.fetcher});
 const result=await c.submit(base,origin);assert.equal(result.ok,true);
 assert.equal(JSON.parse(m.calls[1].options.body).to[0],'altas@example.org');
 assert.equal(JSON.parse(m.calls[2].options.body).reply_to,'altas@example.org');
 const off=createContact({env:{...env,UIC_FORMS_ENABLED:'false'},fetcher:m.fetcher});
 assert.deepEqual(off.config(),{enabled:false});
});
