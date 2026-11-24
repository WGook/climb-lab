import http from 'node:http';
import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('../',import.meta.url)),preview=process.argv.includes('--preview');
const arg=key=>{const i=process.argv.indexOf(key);return i>=0?process.argv[i+1]:null;};
const port=Number(arg('--port')||process.env.PORT||(preview?4173:5173)),host=arg('--host')||'127.0.0.1';
const types={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',json:'application/json',css:'text/css; charset=utf-8',webp:'image/webp',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json',ttf:'font/ttf',mp4:'video/mp4',webm:'video/webm'};
http.createServer(async(req,res)=>{
 try{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),rel=pathname.replace(/^\/+/, '')||'index.html';
 const dir=preview?path.join(base,'dist'):rel==='index.html'||rel.startsWith('src/')?base:path.join(base,'public');
 const file=path.resolve(dir,rel);
 if(!file.startsWith(dir.replace(/\/$/,'')+path.sep)||rel.split('/').some(p=>p.startsWith('.')))throw Error('path');
 if(!preview&&rel==='sw.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end('// Offline caching is enabled by the production build.');return;}
 const st=await stat(file);if(!st.isFile())throw Error('file');
 const headers={'Content-Type':types[path.extname(file).slice(1)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 if(range){const start=+range[1],end=range[2]?Math.min(+range[2],st.size-1):st.size-1;if(start>end){res.writeHead(416);res.end();return;}res.writeHead(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+st.size,'Content-Length':end-start+1});createReadStream(file,{start,end}).pipe(res);}
 else {res.writeHead(200,{...headers,'Content-Length':st.size});if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);}
 }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('파일을 찾을 수 없습니다.');}
}).listen(port,host,()=>console.log('CLIMB / LAB  http://'+host+':'+port));
