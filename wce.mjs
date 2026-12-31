import {createHash} from 'node:crypto';
const historicMobileUrl='https://uic-ce-universal.uic-ce.workers.dev/';
const invalidHosts=new Set(['uic-comunicaciones.onrender.com','uic-ce-gateway.onrender.com']);
export function approvedUrl(value,env={}){
 try{
  const u=new URL(String(value||'').trim());
  if(u.protocol!=='https:'||u.username||u.password||!u.hostname||invalidHosts.has(u.hostname))return '';
  if([...u.searchParams.keys()].some(k=>/token|secret|password|api.?key/i.test(k)))return '';
  const own=env.RENDER_EXTERNAL_URL?new URL(env.RENDER_EXTERNAL_URL).origin:'';
  if(own===u.origin&&u.pathname.startsWith('/acceso-wce'))return '';
  return u.href;
 }catch{return ''}
}

export function ceLinks(env=process.env){
 return {mobile:approvedUrl(env.UIC_CE_MOBILE_URL??(env.UIC_WCE_URL||historicMobileUrl),env)};
}
const WHATSAPP='https://wa.me/5493489650104';
const messageTemplate=`Hola Majo (María José Godoy):
Solicito la Clave Única UIC de activación para UIC CE Universal — Central de Comunicaciones para Empresas.

Responsable: [Nombre y apellido]
Empresa: [Razón social]

Código de Solicitud UIC (UICREQ1):
[Pegá aquí el código generado en la aplicación]

Muchas gracias. Quedo a la espera de la clave de activación para este dispositivo.`;
const script=`const field=document.getElementById('request-message');
const link=document.getElementById('send-request');
const status=document.getElementById('copy-status');
const update=()=>{link.href='https://wa.me/5493489650104?text='+encodeURIComponent(field.value);};
field.addEventListener('input',update);
update();
document.getElementById('copy-request').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(field.value);status.textContent='Mensaje copiado. Podés pegarlo en WhatsApp.';}
 catch{field.focus();field.select();status.textContent='Seleccioná y copiá el texto con tu dispositivo.';}
});`;
const csp="default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-"+createHash('sha256').update(script).digest('base64')+"'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
export function cePage(env=process.env){
 const enabled=Boolean(ceLinks(env).mobile);
 const initialWhatsApp=WHATSAPP+'?text='+encodeURIComponent(messageTemplate);
 return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UIC CE Universal | Unión Industrial de Campana</title>
<style>
:root{color-scheme:light;--navy:#0a2f46;--blue:#087ca4;--muted:#4b6474;--line:#d5e2e8}*{box-sizing:border-box}body{margin:0;background:#f2f7fa;color:var(--navy);font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}header{background:#0b2537;padding:16px 24px}header a{color:#fff;text-decoration:none;font-weight:650}main{max-width:790px;margin:auto;padding:clamp(24px,5vw,56px) 20px}h1{font-size:clamp(30px,5vw,46px);line-height:1.12;letter-spacing:-.025em;margin:0 0 12px}h2{font-size:23px;margin:0 0 12px;line-height:1.2}p{margin:8px 0;color:var(--muted)}.panel{background:white;border:1px solid var(--line);border-radius:14px;padding:clamp(20px,4vw,30px);margin-top:20px}.button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;border-radius:8px;background:var(--blue);color:white;font:inherit;font-weight:650;text-decoration:none;border:1px solid transparent;padding:12px 18px;cursor:pointer;text-align:center}.primary{display:flex;width:100%;margin-top:18px}.secondary{background:white;color:var(--blue);border-color:var(--blue)}.whatsapp{background:#176b4e}.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.actions>*{flex:1 1 200px}.contact{border-left:3px solid var(--blue);padding:7px 14px;margin:18px 0;background:#edf6fa}.contact a{color:#08698f;font-weight:700}ol{padding-left:24px;margin:12px 0}li{padding:0 0 10px 4px}li:last-child{padding-bottom:0}textarea{width:100%;min-height:210px;resize:vertical;border:1px solid #becfd8;border-radius:8px;background:#f9fbfc;color:var(--navy);font:inherit;padding:12px;margin-top:8px}label{font-weight:650}.note{font-size:14px}.pending{background:#f2f4f6;padding:12px;border-radius:8px}a:focus-visible,button:focus-visible,textarea:focus-visible{outline:3px solid #dfaa41;outline-offset:3px}footer{font-size:13px;color:var(--muted);margin-top:25px}
</style></head><body><header><a href="/">← Volver a la Unión Industrial de Campana</a></header><main>
<h1>UIC CE · Comunicaciones Empresarias</h1><p>Una sola aplicación Universal para computadoras, celulares y tablets.</p>
<section class="panel"><h2>UIC CE Universal</h2><p>Compatible con computadoras Windows, iPhone, iPad y Android. Accedé desde tu navegador. No necesitás descargar un instalador independiente.</p>${enabled?'<a class="button primary" href="/acceso-wce/celular">Acceder a UIC CE Universal ↗</a>':'<p class="pending">El acceso no está disponible en este momento. Consultá a Secretaría UIC.</p>'}</section>
<section class="panel"><h2>Cómo solicitar y activar tu licencia</h2><p>Al finalizar el período de prueba, solicitá a la UIC la clave de activación correspondiente a tu instalación.</p>
<ol><li>Abrí <strong>UIC CE Universal → Menú → Licencia</strong> y completá los datos del responsable, empresa, correo y teléfono.</li><li>Presioná <strong>Generar Código de Solicitud</strong> y luego <strong>Copiar código</strong>. El código comienza con <strong>UICREQ1</strong>. No necesitás descargar archivos.</li><li>Pegá ese código en el mensaje de abajo y envialo por WhatsApp a Secretaría UIC. María José Godoy (Majo) gestionará tu solicitud.</li><li>Cuando recibas la <strong>Clave Única UIC (UICLIC1)</strong>, volvé a Menú → Licencia, pegala en el campo de activación y presioná <strong>Activar licencia</strong>.</li></ol>
<div class="contact"><strong>Secretaría de la Unión Industrial de Campana</strong><p>(María José Godoy – Majo)</p><a href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">WhatsApp: +54 9 3489 650104</a></div>
<label for="request-message">Mensaje para solicitar la clave</label><p class="note">Reemplazá los datos entre corchetes y pegá el Código de Solicitud que copiaste en UIC CE. No incluyas contraseñas de correo.</p><textarea id="request-message" rows="11">${messageTemplate}</textarea>
<div class="actions"><button class="button secondary" type="button" id="copy-request">Copiar mensaje</button><a class="button whatsapp" id="send-request" href="${initialWhatsApp}" target="_blank" rel="noopener noreferrer">Enviar WhatsApp a Majo</a></div><p id="copy-status" class="note" role="status" aria-live="polite"></p><p class="note">Revisá el mensaje y confirmá el envío en WhatsApp. La web no guarda ni envía automáticamente los datos.</p></section>
<footer>Unión Industrial de Campana · Web V0.3.3</footer></main><script>${script}</script></body></html>`;
}
export function handleWce(req,res,env=process.env,path='/acceso-wce'){
 const url=ceLinks(env).mobile;
 if(path!=='/acceso-wce'&&url){res.writeHead(302,{Location:url,'Cache-Control':'no-store'});res.end();return;}
 res.writeHead(url?200:503,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':csp});
 res.end(req.method==='HEAD'?'':cePage(env));
}
