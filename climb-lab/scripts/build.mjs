import {readdir,readFile,writeFile,cp,rm,mkdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
process.chdir(root.pathname);
const output='dist';
await rm(output,{recursive:true,force:true});await mkdir(output);
await cp('public',output,{recursive:true});await cp('src',path.join(output,'src'),{recursive:true});await cp('index.html',path.join(output,'index.html'));
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(path.join(dir,e.name)):path.join(dir,e.name)))).flat();}
const {mediaById}=await import('../src/media.js');
for(const entry of Object.values(mediaById).filter(m=>m.src)){
 for(const [file,bytes] of [[entry.src,entry.fileSize],[entry.poster,entry.posterSize],[entry.fallbackSrc,entry.fallbackSize]]){
  if(file&&(await stat(path.join(output,file))).size!==bytes)throw new Error('미디어 매니페스트 용량 불일치 '+file);
 }
}
const files=(await walk(output)).map(f=>f.slice(output.length+1)).filter(p=>(!p.startsWith('media/exercises/')||p.endsWith('/poster.webp'))&&!p.endsWith('.txt')).sort();
const hash=createHash('sha256');for(const f of files)hash.update(await readFile(path.join(output,f)));
const sw=await readFile('scripts/worker.template.js','utf8');hash.update(sw);
const tgu=mediaById.tgu;
await writeFile('dist/sw.js',sw.replace('CORE_VERSION',hash.digest('hex').slice(0,14))
 .replace('CORE_FILES',JSON.stringify(files.map(f=>'./'+f)))
 .replace('TGU_MEDIA_FILES',JSON.stringify([tgu.src,tgu.fallbackSrc,tgu.poster])));
console.log('Built dist with '+files.length+' offline core files.');
