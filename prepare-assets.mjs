import {readFileSync,mkdirSync,rmSync,statSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {prepareDocumentCopies} from './prepare-documentos.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'contenido-manifest.json'),'utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const output=join(root,'public');
rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
for(const [file,digest] of Object.entries(manifest.files)){
 if(!/^(assets\/[A-Za-z0-9_-]+\.(webp|jpg|png)|media\/\d{4}\.(jpg|png|webp|gif)|documentos-locales\/\d{3}\.pdf)$/.test(file))throw Error('Ruta inválida: '+file);
 const source=join(root,file);
 if(!statSync(source).isFile()||hash(source)!==digest)throw Error('Archivo ausente o dañado: '+file);
 const destination=join(output,file);mkdirSync(dirname(destination),{recursive:true});copyFileSync(source,destination);
}
console.log('Contenido institucional verificado: '+Object.keys(manifest.files).length+' archivos.');
const consultas=prepareDocumentCopies(root,output);
if(consultas.length!==371) throw Error('Distribución integral incompleta: se requieren las 371 copias de consulta y se encontraron '+consultas.length);
