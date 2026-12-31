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
 return {
  mobile:approvedUrl(env.UIC_CE_MOBILE_URL??(env.UIC_WCE_URL||historicMobileUrl),env),
  windows:approvedUrl(env.UIC_CE_WINDOWS_URL,env)
 };
}
export function cePage(env=process.env,agent=''){
 const links=ceLinks(env);
 const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(agent);
 const button=(url,path,label)=>url?'<a class="button" href="'+path+'">'+label+' <span aria-hidden="true">↗</span></a>':'<p class="pending">Acceso pendiente de publicación.</p>';
 return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UIC CE | Unión Industrial de Campana</title>
<style>
:root{color-scheme:light;--navy:#0a2f46;--blue:#007ca6;--muted:#486473;--line:#d4e2e8}*{box-sizing:border-box}body{margin:0;background:#f2f7fa;color:var(--navy);font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}header{background:#0b2537;color:#fff;padding:16px 24px}header a{color:#fff;text-decoration:none;font-weight:600}main{max-width:960px;margin:auto;padding:clamp(24px,5vw,72px) 20px}h1{font-size:clamp(30px,5vw,48px);line-height:1.12;letter-spacing:-.03em;margin:0 0 12px}h2{font-size:24px;line-height:1.2;margin:12px 0 8px}p{margin:8px 0;color:var(--muted)}.intro{max-width:650px;margin-bottom:26px}.notice{background:#e3f4fb;padding:14px 18px;border-radius:9px;margin:0 0 22px;color:#064f6c}.mobile-note{display:none}.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}.panel{background:white;border:1px solid var(--line);border-radius:14px;padding:26px;display:flex;flex-direction:column;align-items:flex-start;gap:9px}.panel p{flex:1}.symbol{width:46px;height:46px;border:2px solid #1587a8;border-radius:9px;display:grid;place-items:center;color:#087ca0;font-size:24px;font-weight:bold;background:#eaf7fa}.button{display:inline-flex;align-items:center;justify-content:space-between;gap:18px;background:#087ca4;color:white;border-radius:8px;padding:13px 16px;font-weight:650;text-decoration:none;min-height:48px;width:100%;margin-top:10px}.button:focus-visible,header a:focus-visible,footer a:focus-visible{outline:3px solid #e1a51b;outline-offset:3px}.pending{font-size:14px;background:#f0f4f6;padding:12px;border-radius:8px;width:100%;font-weight:600}.help{margin-top:28px;padding:20px 0;border-top:1px solid var(--line)}footer{color:#526974;font-size:13px;margin-top:28px}footer a,.help a{color:#096484}.mobile .mobile-note{display:block}.mobile .desktop-note{display:none}.mobile .mobile-panel{order:-1;border:2px solid #087ca4}.mobile .grid{grid-template-columns:1fr}
@media(max-width:700px){.grid{grid-template-columns:1fr}.mobile-panel{order:-1;border:2px solid #087ca4}.mobile-note{display:block}.desktop-note{display:none}.panel{padding:22px}}
</style></head><body class="${mobile?'mobile':''}"><header><a href="/">← Volver a la Unión Industrial de Campana</a></header><main>
<div class="intro"><h1>UIC CE · Comunicaciones Empresarias</h1><p>Elegí la modalidad que corresponda a tu dispositivo.</p></div>
<p class="notice mobile-note"><strong>¿Ingresás desde un celular o tablet?</strong> Elegí UIC CE Universal. El instalador de Windows no funciona en iPhone ni Android.</p>
<p class="notice desktop-note"><strong>¿Ingresás desde una computadora?</strong> Podés elegir la aplicación local de Windows o la versión Universal desde el navegador.</p>
<div class="grid">
<section class="panel windows-panel"><span class="symbol" aria-hidden="true">▦</span><h2>Windows · aplicación instalable</h2><p>Para computadoras con Windows. Funciona con almacenamiento local y licenciamiento por dispositivo.</p><p><strong>No compatible con celulares.</strong></p>${button(links.windows,'/acceso-wce/windows','Descargar para Windows')}</section>
<section class="panel mobile-panel"><span class="symbol" aria-hidden="true">▯</span><h2>Celular y tablet · UIC CE Universal</h2><p>Para iPhone, iPad y Android. También accesible desde el navegador de una computadora. No requiere descargar un archivo .exe.</p><p>Abrí el acceso desde Safari o Chrome y seguí las instrucciones de instalación de la aplicación.</p>${button(links.mobile,'/acceso-wce/celular','Abrir UIC CE Universal')}</section>
</div><section class="help"><h2>Licencia y asistencia</h2><p>Las modalidades mantienen su propio licenciamiento. Para solicitar ayuda, comunicate con <a href="/#/contacto">Secretaría UIC</a>.</p></section>
<footer>Unión Industrial de Campana · Web V0.2.11</footer></main></body></html>`;
}
export function handleWce(req,res,env=process.env,path='/acceso-wce'){
 if(path==='/acceso-wce'){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Vary':'User-Agent','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"});
  res.end(req.method==='HEAD'?'':cePage(env,req.headers?.['user-agent']||''));return;
 }
 const links=ceLinks(env),url=path==='/acceso-wce/windows'?links.windows:links.mobile;
 if(url){res.writeHead(302,{Location:url,'Cache-Control':'no-store'});res.end();return;}
 res.writeHead(503,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"});
 res.end(req.method==='HEAD'?'':cePage(env,req.headers?.['user-agent']||''));
}
