import {readFileSync,mkdirSync,rmSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {prepareDocumentCopies} from './prepare-documentos.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'contenido-manifest.json'),'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const output=join(root,'public');
rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
for(const pack of manifest.packs){
 if(!/^contenido-\d{2}\.tar\.gz$/.test(pack.name))throw Error('Nombre de paquete inválido');
 const file=join(root,pack.name);
 if(hash(file)!==pack.sha256)throw Error('Paquete dañado: '+pack.name);
 execFileSync('tar',['-xzf',file,'-C',output],{stdio:'inherit'});
}
for(const [file,digest] of Object.entries(manifest.files)){
 if(!/^(assets\/[A-Za-z0-9_-]+\.(webp|jpg|png)|media\/\d{4}\.(jpg|png|webp|gif)|documentos-locales\/\d{3}\.pdf)$/.test(file)||!statSync(join(output,file)).isFile()||hash(join(output,file))!==digest)throw Error('Archivo dañado: '+file);
}
console.log('Contenido institucional verificado: '+Object.keys(manifest.files).length+' archivos.');

prepareDocumentCopies(root,output);
