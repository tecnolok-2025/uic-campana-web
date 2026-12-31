// Private, read-only website plus explicit contact submissions. No database or
// applicant data on disk. Mail provider and bot protection stay disabled by default.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const catalog=JSON.parse(readFileSync(new URL('./membership-catalog.json',import.meta.url),'utf8'));
const emailPattern=/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/u;
const validEmail=x=>typeof x==='string'&&x.length<=254&&emailPattern.test(x);
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maxPDF=3*1024*1024;
export const MAX_CONTACT_BYTES=9*1024*1024;
class ContactError extends Error {constructor(status,message){super(message);this.status=status}}
const fail=(message,status=422)=>{throw new ContactError(status,message)};
function val(x,n,label,required=false){
 if(x==null)x='';
 if(typeof x!=='string')fail('Revisá '+label+'.');
 const value=x.trim();
 if(value.length>n||required&&!value||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value))fail('Revisá '+label+'.');
 return value;
}
function enumVal(x,arr,label){if(!arr.includes(x))fail('Seleccioná '+label+'.');return x}
export function validateContact(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('Solicitud inválida.');
 if(raw.honeypot)fail('Solicitud no válida.',400);
 if(raw.consent!==true)fail('Debés autorizar el tratamiento de tus datos.');
 const kind=enumVal(raw.kind,['contact','membership'],'el tipo de solicitud');
 const membership=kind==='membership';
 const f={kind,name:val(raw.name,120,'el nombre',true),email:val(raw.email,254,'el correo',true),phone:val(raw.phone,50,'el celular',membership),company:val(raw.company,180,'la razón social',membership),message:val(raw.message,3000,'el mensaje',!membership)};
 if(!validEmail(f.email))fail('Revisá la dirección de correo electrónico.');
 if(!uuidPattern.test(raw.requestId||''))fail('Identificador de solicitud no válido.');
 if(!/^[^\r\n]+$/.test(f.name))fail('Revisá el nombre.');
 f.requestId=raw.requestId.toLowerCase();
 if(membership){
  Object.assign(f,{purpose:enumVal(raw.purpose,catalog.purposes,'el trámite'),cuit:val(raw.cuit,13,'el CUIT',true),website:val(raw.website,300,'el sitio web'),companyphone:val(raw.companyphone,50,'el teléfono de la empresa'),address:val(raw.address,200,'la dirección',true),city:val(raw.city,100,'la localidad'),province:val(raw.province,100,'la provincia'),sector:enumVal(raw.sector,catalog.sectors,'el rubro'),sectorOther:val(raw.sectorOther,120,'el rubro alternativo'),size:enumVal(raw.size,catalog.sizes,'el tamaño de empresa'),subscribe:raw.subscribe===true});
  if(!/^\d{2}-?\d{8}-?\d$/.test(f.cuit))fail('El CUIT debe tener 11 dígitos.');
  if(f.website){try{const url=new URL(f.website);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error()}catch{fail('Revisá el sitio web. Debe iniciar con https:// o http://.')}}
  if(f.sector==='Otro'&&!f.sectorOther)fail('Describí el rubro alternativo.');
  if(f.sector!=='Otro')f.sectorOther='';
  if(!Array.isArray(raw.activities)||raw.activities.length>3)fail('Revisá las actividades.');
  const seen=new Set();f.activities=raw.activities.map(a=>{
   const area=catalog.areas.find(x=>x.id===a?.area);
   if(!area||seen.has(area.id)||!Array.isArray(a.selected)||!a.selected.length||a.selected.length>area.items.length)fail('Revisá las actividades seleccionadas.');
   seen.add(area.id);
   const selected=[...new Set(a.selected.map(x=>enumVal(x,area.items,'una actividad válida')))];
   const other=selected.includes('Otra actividad')?val(a.other,500,'la descripción de otra actividad',true):'';
   return {area:area.id,selected,other};
  });
  if(['Solicitud de alta como socio','Actualizar planilla técnica'].includes(f.purpose)&&!f.activities.length)fail('Seleccioná al menos una actividad.');
 }
 const files=raw.files??[];if(!Array.isArray(files)||files.length>2||(!membership&&files.length))fail('Adjuntos inválidos.');
 const kinds=new Set();f.files=files.map(a=>{
  if(!['inscripcion','tecnica'].includes(a?.kind)||kinds.has(a.kind)||typeof a.content!=='string'||a.content.length>Math.ceil(maxPDF/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(a.content))fail('Cada adjunto debe ser un PDF de hasta 3 MB.');
  kinds.add(a.kind);
  const bytes=Buffer.from(a.content,'base64');
  if(bytes.length>maxPDF||bytes.length<12||bytes.subarray(0,5).toString()!=='%PDF-')fail('El archivo no parece un PDF válido.');
  return {filename:a.kind==='inscripcion'?'planilla-inscripcion.pdf':'planilla-tecnica.pdf',content:a.content};
 });
 return f;
}
export function institutionText(f){
 const lines=['Unión Industrial de Campana — '+(f.kind==='membership'?'Gestión de socios':'Consulta'),'Referencia: '+f.requestId,'','Nombre: '+f.name,'Correo: '+f.email,'Celular: '+f.phone,'Empresa: '+f.company];
 if(f.kind==='membership'){
  lines.push('Trámite: '+f.purpose,'CUIT: '+f.cuit,'Sitio web: '+f.website,'Teléfono empresa: '+f.companyphone,'Dirección: '+f.address,'Localidad: '+f.city,'Provincia: '+f.province,'Rubro: '+f.sector+(f.sectorOther?' - '+f.sectorOther:''),'Tamaño: '+f.size,'');
  for(const a of f.activities){lines.push(catalog.areas.find(x=>x.id===a.area).label+': '+a.selected.join(', ')+(a.other?' — '+a.other:''))}
  lines.push('Interés en comunicaciones institucionales: '+(f.subscribe?'Sí':'No'));
 }
 lines.push('','Mensaje: '+f.message,'','Autorización de tratamiento de datos: aceptada.','Adjuntos: '+f.files.map(a=>a.filename).join(', '));
 return lines.join('\n');
}
export function createContact({env=process.env,fetcher=fetch,clock=Date.now}={}){
 const contactRecipient=String(env.UIC_CONTACT_EMAIL||'').trim(),membershipRecipient=String(env.UIC_MEMBERSHIP_EMAIL||contactRecipient).trim(),sender=String(env.UIC_EMAIL_FROM||'').trim();
 const apiKey=String(env.RESEND_API_KEY||'').trim(),siteKey=String(env.UIC_TURNSTILE_SITE_KEY||'').trim(),secret=String(env.UIC_TURNSTILE_SECRET_KEY||'').trim();
 const origins=new Set();for(const entry of String(env.UIC_PUBLIC_ORIGINS||env.RENDER_EXTERNAL_URL||'').split(',').map(x=>x.trim()).filter(Boolean)){
  try{const u=new URL(entry);if(u.protocol==='https:'&&!u.username&&!u.password)origins.add(u.origin)}catch{}
 }
 const enabled=String(env.UIC_FORMS_ENABLED??'true').toLowerCase()!=='false'&&validEmail(contactRecipient)&&validEmail(membershipRecipient)&&validEmail(sender)&&!!apiKey&&!!siteKey&&!!secret&&origins.size>0;
 const limit=new Map();let global=[];
 const emailKey=x=>createHash('sha256').update(x.toLowerCase()).digest('hex');
 function checkRate(email){
  const at=clock(),hour=3600000;
  global=global.filter(t=>at-t<hour);
  for(const [key,v] of limit)if(at-v.last>hour)limit.delete(key);
  const key=emailKey(email),entry=limit.get(key)||{n:0,last:at};
  if(global.length>=20||entry.n>=3)fail('Se alcanzó el límite temporal de solicitudes. Reintentá más tarde.',429);
  return ()=>{global.push(at);limit.set(key,{n:entry.n+1,last:at})};
 }
 async function verifyCaptcha(token,origin){
  if(typeof token!=='string'||!token||token.length>2048)fail('Completá la verificación de seguridad.',400);
  let data;try{
   const r=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(12000),redirect:'error'});
   if(!r.ok)throw Error();data=await r.json();
  }catch{fail('No se pudo verificar la seguridad. Reintentá.',503)}
  if(data.success!==true||data.hostname!==new URL(origin).hostname||data.action!=='uic_contact')fail('Verificación vencida o inválida. Reintentá.',400);
 }
 async function sendMail(payload,key){
  try{
   const r=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000),redirect:'error'});
   if(!r.ok)return false;const data=await r.json();return typeof data.id==='string'&&!!data.id;
  }catch{return false}
 }
 function config(){return enabled?{enabled:true,siteKey}:{enabled:false}}
 async function submit(raw,origin){
  if(!enabled)fail('El correo institucional todavía no fue habilitado. No se enviaron los datos.',503);
  if(!origins.has(origin))fail('Origen de la solicitud no autorizado.',403);
  const f=validateContact(raw);
  const recipient=f.kind==='membership'?membershipRecipient:contactRecipient;
  // Server verification, rate limit and a fixed institutional recipient: no open relay.
  await verifyCaptcha(raw.captchaToken,origin);
  const charge=checkRate(f.email);charge();
  const reference=f.requestId;
  const subject=f.kind==='membership'?'UIC · Gestión de socios':'UIC · Consulta institucional';
  const internal={from:'Unión Industrial de Campana <'+sender+'>',to:[recipient],reply_to:f.email,subject:subject+' · '+reference.slice(0,8),text:institutionText(f),...(f.files.length?{attachments:f.files}:{})};
  if(!await sendMail(internal,'uic-institution/'+reference))fail('No se pudo confirmar el envío a la UIC. Reintentá con los mismos datos.',502);
  // Never send the application, CUIT, attachments or sensitive fields to the email supplied.
  const receipt={from:'Unión Industrial de Campana <'+sender+'>',to:[f.email],reply_to:recipient,subject:'UIC · Acuse de recibo de tu solicitud',text:'Recibimos tu solicitud a través de la web de la Unión Industrial de Campana. La Secretaría revisará tu gestión.\n\nReferencia: '+reference+'\n\nEste mensaje no constituye aprobación del alta como socio. Si no realizaste la solicitud, podés ignorar este correo.'};
  const receiptSent=await sendMail(receipt,'uic-receipt/'+reference);
  return {ok:true,reference,receipt:receiptSent};
 }
 return {config,submit};
}
export async function handleContact(req,res,path,contact){
 if(!['/api/contact','/api/contact/config'].includes(path))return false;
 function json(status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?'':JSON.stringify(data));return true;
 }
 if(path==='/api/contact/config')return ['GET','HEAD'].includes(req.method)?json(200,contact.config()):json(405,{message:'Método no permitido.'});
 if(req.method!=='POST')return json(405,{message:'Método no permitido.'});
 if(!contact.config().enabled)return json(503,{message:'El envío institucional todavía no fue habilitado.'});
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(415,{message:'Formato no admitido.'});
 if(Number(req.headers['content-length']||0)>MAX_CONTACT_BYTES)return json(413,{message:'Los adjuntos superan el tamaño permitido.'});
 try{
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>MAX_CONTACT_BYTES){json(413,{message:'Los adjuntos superan el tamaño permitido.'});return true}chunks.push(chunk)}
  let raw;try{raw=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return json(400,{message:'Solicitud inválida.'})}
  const result=await contact.submit(raw,req.headers.origin||'');return json(200,result);
 }catch(err){return json(err instanceof ContactError?err.status:500,{message:err instanceof ContactError?err.message:'No se pudo procesar la solicitud.'})}
}
