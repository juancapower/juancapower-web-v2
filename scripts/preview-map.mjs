// Loopback only. No requests to third-party APIs or real databases.
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {build} from 'astro';
import {createHandler} from '../backend/worker.mjs';
import {testDatabase, testEnv} from '../backend/testing.mjs';

const port=4344;
const origin='http://127.0.0.1:'+port;
const root=resolve('.private/map-preview');
Object.assign(process.env,{MAP_PDF_PREVIEW:'1',BASE_PATH:'/',SITE_URL:origin});
await build({logLevel:'error'});
const {db}=testDatabase();
const env={...testEnv(db),ALLOWED_ORIGINS:origin,MAP_CONTROLLED_TEST_ONLY:'false',
  MAP_PDF_ENABLED:'true',MAP_PRIVACY_VERSION:'mapa-pdf-v1',MAP_LEDGER_DAYS:'1',
  LIVE_SENDS_ENABLED:'true',CAPTURE_ENABLED:'false',BREVO_LIST_ID:'15',TURNSTILE_SECRET:'example'};
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2',
  '.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.pdf':'application/pdf','.vtt':'text/vtt'};
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.headers.host!==new URL(origin).host)return res.writeHead(403).end();
  try{
    const path=decodeURIComponent(new URL(req.url,origin).pathname);
    if(path==='/v1/map/code'||path==='/v1/map/report'){
      if(req.method!=='POST'||req.headers.origin!==origin||!(Number(req.headers['content-length'])<=4096))return res.writeHead(403).end();
      const parts=[];
      for await(const part of req)parts.push(part);
      const body=Buffer.concat(parts);
      if(!/@example\.invalid$/i.test(JSON.parse(body).email))return res.writeHead(400).end('{"error":"INVALID"}');
      let demoCode;
      const handle=createHandler({fetcher:async(url,opts)=>{
        if(url==='https://challenges.cloudflare.com/turnstile/v0/siteverify')
          return Response.json({success:true,action:'map_pdf',hostname:'127.0.0.1'});
        if(url==='https://api.brevo.com/v3/contacts')return Response.json({id:123});
        if(url!=='https://api.brevo.com/v3/smtp/email')throw Error('No external network');
        const mail=JSON.parse(opts.body);
        if(!mail.attachment)demoCode=mail.htmlContent.match(/>(\d{6})</)?.[1];
        return Response.json({messageId:'demo'});
      }});
      const out=await handle(new Request(origin+path,{method:'POST',headers:req.headers,body}),env);
      const json=await out.json();
      return res.writeHead(out.status,{'Content-Type':'application/json'}).end(JSON.stringify({...json,demoCode}));
    }
    let file=resolve(root,'.'+path);
    if(file!==root&&!file.startsWith(root+sep))return res.writeHead(403).end();
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(data);
  }catch{res.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log(origin+'/test-power4/'));
