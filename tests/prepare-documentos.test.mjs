import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {prepareDocumentCopies} from '../prepare-documentos.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
test('los lotes parciales esperan; ambos completos reconstruyen y verifican el documento',()=>{
 const root=mkdtempSync(join(tmpdir(),'uic-doc-')),out=join(root,'public');
 try{
  const a=Buffer.from('%PDF-1.4\n'),b=Buffer.from('ejemplo\n%%EOF\n'),all=Buffer.concat([a,b]);
  const dir=join(root,'archivo-documental','contenido','lote-001');mkdirSync(dir,{recursive:true});
  const partes=[a,b].map((x,i)=>({ruta:'lote-001/UIC-PDF-001.part-00'+(i+1),bytes:x.length,sha256:sha(x)}));
  writeFileSync(join(root,'archivo-documental','catalogo.json'),JSON.stringify({documentos:[{id:'001',consulta:{tipo:'optimizada',bytes:all.length,sha256:sha(all),partes}}]}));
  writeFileSync(join(dir,'UIC-PDF-001.part-001'),a);
  assert.deepEqual(prepareDocumentCopies(root,out),[]);
  assert.equal(existsSync(join(out,'archivo-documental','001.pdf')),false);
  writeFileSync(join(dir,'UIC-PDF-001.part-002'),b);
  assert.deepEqual(prepareDocumentCopies(root,out),[{id:'001',tipo:'optimizada',bytes:all.length}]);
  assert.deepEqual(readFileSync(join(out,'archivo-documental','001.pdf')),all);
  writeFileSync(join(dir,'UIC-PDF-001.part-002'),Buffer.alloc(b.length));
  assert.throws(()=>prepareDocumentCopies(root,out),/Parte dañada/);
 } finally{rmSync(root,{recursive:true,force:true})}
});
