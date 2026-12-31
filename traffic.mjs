// Minimal operational diagnostics. No IPs, request bodies, full URLs, cookies or user-agent strings.
const endpoints=new Set(['/','/index.html','/healthz','/api/instagram','/api/archivo-documental','/api/contact/config','/api/contact','/acceso-wce','/acceso-wce/windows','/acceso-wce/celular']);
export function trafficEvent(req,path,env=process.env){
 if(String(env.UIC_TRAFFIC_LOG??'true').toLowerCase()==='false'||!endpoints.has(path))return null;
 const agent=String(req.headers['user-agent']||'').slice(0,512);
 const kind=/wordpress|jetpack/i.test(agent)?'wordpress':/bot|crawler|spider|uptime|monitor|pingdom|healthcheck|render/i.test(agent)?'bot-o-monitor':/mozilla|chrome|safari|firefox/i.test(agent)?'navegador-posible':'otro';
 // Never report the user's complete referrer, which may include private information.
 let source='sin-referente';try{const u=new URL(String(req.headers.referer||''));if(['https:','http:'].includes(u.protocol))source=u.hostname.slice(0,100)}catch{}
 return {endpoint:path,method:['GET','HEAD','POST'].includes(req.method)?req.method:'otro',source,agent:kind};
}
