import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.join(base, 'dist');
const ghlRoot = path.join(base, 'ghl');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.pdf':'application/pdf','.svg':'image/svg+xml','.png':'image/png'};
createServer(async (req,res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); } catch { pathname='/404.html'; }
  const activeRoot = pathname === '/ghl' || pathname.startsWith('/ghl/') ? ghlRoot : root;
  const relativePath = activeRoot === ghlRoot ? pathname.replace(/^\/ghl/, '') : pathname;
  let target = path.resolve(activeRoot, `.${relativePath}`);
  if (!target.startsWith(activeRoot + path.sep) && target !== activeRoot) target=path.join(root,'404.html');
  try {
    let info=await stat(target);
    if(info.isDirectory()) target=path.join(target,'index.html');
    const data=await readFile(target);
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    res.end(data);
  } catch {
    try {res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(await readFile(path.join(root,'404.html')));}
    catch {res.writeHead(500);res.end('Build the site first.');}
  }
}).listen(4321,()=>console.log('Serving dist at http://localhost:4321'));
