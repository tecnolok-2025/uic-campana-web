import {readFileSync,existsSync,mkdirSync,openSync,writeSync,closeSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
// Incoming files are add-only, in small separately committable batches.
export function prepareDocumentCopies(root,output){
 const data=JSON.parse(readFileSync(join(root,'archivo-documental','catalogo.json'),'utf8'));
 const visible=join(output,'archivo-documental');mkdirSync(visible,{recursive:true});
 const result=[];
 for(const d of data.documentos){
  const c=d.consulta;if(!c)continue;
  if(!/^\d{3}$/.test(d.id)||!['original','optimizada'].includes(c.tipo)||!Number.isSafeInteger(c.bytes)||c.bytes<12||!Array.isArray(c.partes)||!c.partes.length||!/^([a-f0-9]{64})$/.test(c.sha256))throw Error('Catálogo de consulta inválido '+d.id);
  let complete=true;
  for(const p of c.partes){
   if(!/^lote-\d{3}\/UIC-PDF-\d{3}(?:\.pdf|\.part-\d{3})$/.test(p.ruta)||!p.ruta.includes('/UIC-PDF-'+d.id)||!Number.isSafeInteger(p.bytes)||p.bytes<1||p.bytes>20*1024*1024||!/^[a-f0-9]{64}$/.test(p.sha256))throw Error('Parte inválida '+d.id);
   const path=join(root,'archivo-documental','contenido',p.ruta);
   if(!existsSync(path)){complete=false;continue}
   if(statSync(path).size!==p.bytes||sha(readFileSync(path))!==p.sha256)throw Error('Parte dañada: '+p.ruta);
  }
  if(!complete)continue;
  const path=join(visible,d.id+'.pdf'),temp=path+'.partial',fd=openSync(temp,'w');
  const hash=createHash('sha256');let total=0;
  try{
   for(const p of c.partes){const bytes=readFileSync(join(root,'archivo-documental','contenido',p.ruta));let cursor=0;while(cursor<bytes.length)cursor+=writeSync(fd,bytes,cursor,bytes.length-cursor);hash.update(bytes);total+=bytes.length;}
  }finally{closeSync(fd)}
  if(total!==c.bytes||hash.digest('hex')!==c.sha256){rmSync(temp,{force:true});throw Error('PDF reconstruido no coincide: '+d.id)}
  renameSync(temp,path);result.push({id:d.id,tipo:c.tipo,bytes:c.bytes});
 }
 writeFileSync(join(visible,'indice.json'),JSON.stringify(result));
 console.log('Copias de consulta instaladas y verificadas: '+result.length);
 return result;
}
