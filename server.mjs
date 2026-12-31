import {createServer} from 'node:http';
import {createReadStream,statSync,existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,extname} from 'node:path';
import {createGzip} from 'node:zlib';
import {createInstagram} from './instagram.mjs';
import {createContact,handleContact} from './contact.mjs';
import {createArchive} from './archivo-documental.mjs';
import {handleWce} from './wce.mjs';
import {trafficEvent} from './traffic.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
const publicDir=join(root,'public');
if(!existsSync(join(publicDir,'assets','hero-v105-01.webp')))throw Error('Ejecute npm run build antes de iniciar.');
const ig=createInstagram();
const contact=createContact();
const consultas=JSON.parse(readFileSync(join(publicDir,'archivo-documental','indice.json'),'utf8'));
const consultaMap=new Map(consultas.map(x=>[x.id,x]));
const archive=createArchive({consultas});
const mime={'.html':'text/html; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.pdf':'application/pdf'};
const app=createServer(async(req,res)=>{
 let path;try{path=new URL(req.url,'http://localhost').pathname}catch{res.writeHead(400);res.end();return}
 const event=trafficEvent(req,path);if(event)console.log('UIC_TRAFFIC '+JSON.stringify(event));
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 if(await handleContact(req,res,path,contact))return;
 const docMatch=/^\/archivo-documental\/([0-9]{3})(-original)?\.pdf$/.exec(path);
 const webCopy=docMatch&&consultaMap.get(docMatch[1]);
 const localDoc=webCopy&&(!docMatch[2]||webCopy.tipo==='original')?join(publicDir,'archivo-documental',docMatch[1]+'.pdf'):null;
 if(!localDoc&&await archive.handle(req,res,path))return;
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return}
 if(path==='/healthz'){res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end(req.method==='HEAD'?'':'ok · UIC Web V0.2.10');return}
 if(['/acceso-wce','/acceso-wce/windows','/acceso-wce/celular'].includes(path)){handleWce(req,res,process.env,path);return;}
 if(path==='/api/instagram'){
  if(req.method==='HEAD'){res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end();return;}
  const data=await ig.get();res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(req.method==='HEAD'?'':JSON.stringify(data));return;
 }
 let file;
 if(localDoc)file=localDoc;
 else if(path==='/'||path==='/index.html')file=join(root,'index.html');
 else if(/^\/assets\/[A-Za-z0-9_-]+\.(webp|jpg|png)$/.test(path)||/^\/media\/\d{4}\.(jpg|png|webp|gif)$/.test(path)||/^\/documentos-locales\/\d{3}\.pdf$/.test(path))file=join(publicDir,path.slice(1));
 else{res.writeHead(404);res.end('No encontrado');return}
 try{
  const st=statSync(file);if(!st.isFile())throw Error();
  const ext=extname(file),gzip=ext==='.html'&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
  const h={'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':ext==='.html'?'no-cache':'public,max-age=86400',Vary:'Accept-Encoding'};
  if(gzip)h['Content-Encoding']='gzip';else h['Content-Length']=st.size;
  // PDF viewers may request byte ranges.
  let options={},code=200;
  if(ext==='.pdf'){
   h['Accept-Ranges']='bytes';const range=req.headers.range;
   if(range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(range);
    let start=m?.[1]?Number(m[1]):m?.[2]?Math.max(0,st.size-Number(m[2])):NaN,end=m?.[1]&&m?.[2]?Math.min(Number(m[2]),st.size-1):st.size-1;
    if(!m||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||start>=st.size){res.writeHead(416,{'Content-Range':'bytes */'+st.size});res.end();return}
    options={start,end};code=206;h['Content-Range']='bytes '+start+'-'+end+'/'+st.size;h['Content-Length']=end-start+1;
   }
  }
  res.writeHead(code,h);if(req.method==='HEAD'){res.end();return}
  const stream=createReadStream(file,options);stream.on('error',()=>res.destroy());if(gzip)stream.pipe(createGzip({level:3})).pipe(res);else stream.pipe(res);
 }catch{res.writeHead(404);res.end('No encontrado')}
});
app.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('UIC Web V0.2.10 disponible'));
