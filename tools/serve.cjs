
const http=require('http'), fs=require('fs'), path=require('path');
const ROOT=path.resolve(process.argv[2]), port=+(process.argv[3]||8123);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);
  if(p==='/')p='/index.html';
  const f=path.resolve(ROOT,'.'+p);
  if(!f.startsWith(ROOT)){res.writeHead(403,{'content-type':'text/plain'}).end('forbidden');return;}
  fs.readFile(f,(e,b)=>{
    if(e){res.writeHead(404,{'content-type':'text/plain'}).end('404');return;}
    res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}).end(b);
  });
}).listen(port,'127.0.0.1',()=>console.log('serving '+ROOT+' on http://127.0.0.1:'+port));
