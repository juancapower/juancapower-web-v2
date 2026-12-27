// Loopback only. No requests to third-party APIs or real databases.
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {build} from 'astro';
import {createHandler} from '../backend/worker.mjs';
import {testDatabase, testEnv} from '../backend/testing.mjs';
import library from '../src/data/library.json' with {type:'json'};

const port=4344;
const origin='http://127.0.0.1:'+port;
const root=resolve('.private/map-preview');
Object.assign(process.env,{MAP_PDF_PREVIEW:'1',BASE_PATH:'/',SITE_URL:origin});
await build({logLevel:'error'});
const {db}=testDatabase();
// Local-only transport. CI has no private documents and exercises the attachment contract with a marker.
const files={}, originals=new Map();
for(const key of Object.keys(library.items)){
  const pdf=await readFile('.private/resources/'+key+'.pdf').catch(err=>{
    if(err.code!=='ENOENT')throw err;
    return null;
  });
  if(pdf) originals.set('/'+key+'.pdf',pdf);
  files[key]=pdf?.toString('base64')??btoa('%PDF-1.7 test-only');
}
if(originals.size && originals.size!==Object.keys(library.items).length)throw Error('Biblioteca local incompleta');
const env={...testEnv(db),ALLOWED_ORIGINS:origin,MAP_CONTROLLED_TEST_ONLY:'false',
  BREVO_MARKETING_LIST_ID:'16',BREVO_DOI_TEMPLATE_ID:'1',DOI_REDIRECT_URL:'https://www.juancapower.com/recursos/',
  ...(originals.size ? {LIBRARY:{fetch:async url=>new Response(originals.get(new URL(url).pathname))}} : {RESOURCE_FILES:files}),
  RESOURCES_PDF_ENABLED:'true',RESOURCES_CONTROLLED_TEST_ONLY:'false',
  RESOURCES_PRIVACY_VERSION:library.version,RESOURCES_LEDGER_DAYS:'1',
  MAP_PDF_ENABLED:'true',MAP_PRIVACY_VERSION:'mapa-pdf-v2',MAP_LEDGER_DAYS:'1',
  LIVE_SENDS_ENABLED:'true',CAPTURE_ENABLED:'false',BREVO_LIST_ID:'15',TURNSTILE_SECRET:'example'};
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2',
  '.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.pdf':'application/pdf','.vtt':'text/vtt'};
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.headers.host!==new URL(origin).host)return res.writeHead(403).end();
  try{
    const path=decodeURIComponent(new URL(req.url,origin).pathname);
    const resource=Object.keys(library.items).find(key=>path==='/v1/resources/'+key);
    if(path==='/v1/map/report'||resource){
      if(req.method!=='POST'||req.headers.origin!==origin||!(Number(req.headers['content-length'])<=4096))return res.writeHead(403).end();
      const parts=[];
      for await(const part of req)parts.push(part);
      const body=Buffer.concat(parts);
      if(!/@example\.invalid$/i.test(JSON.parse(body).email))return res.writeHead(400).end('{"error":"INVALID"}');
      // Rehearse the email phase without relying on the workstation date.
      const handle=createHandler({clock:()=>Math.max(Date.now(),Date.parse(library.items.crea2027.emailFrom)),fetcher:async(url,opts)=>{
        if(url==='https://challenges.cloudflare.com/turnstile/v0/siteverify')
          return Response.json({success:true,action:resource?'resource_pdf':'map_pdf',hostname:'127.0.0.1'});
        if(!resource && url==='https://api.brevo.com/v3/contacts')return Response.json({id:123});
        if(url==='https://api.brevo.com/v3/contacts/doubleOptinConfirmation')return new Response(null,{status:204});
        if(url!=='https://api.brevo.com/v3/smtp/email')throw Error('No external network');
        if(resource){
          const message=JSON.parse(opts.body);
          if(message.to[0].email==='hola@juancapower.com'){
            if(message.attachment||message.replyTo?.email!==JSON.parse(body).email)throw Error('Owner notification mismatch');
          }else if(message.to[0].email!==JSON.parse(body).email||message.attachment?.[0]?.content!==files[resource]){
            throw Error('Reader attachment mismatch');
          }
        }
        return Response.json({messageId:'demo'});
      }});
      const out=await handle(new Request(origin+path,{method:'POST',headers:req.headers,body}),env);
      const json=await out.json();
      return res.writeHead(out.status,{'Content-Type':'application/json'}).end(JSON.stringify(json));
    }
    let file=resolve(root,'.'+path);
    if(file!==root&&!file.startsWith(root+sep))return res.writeHead(403).end();
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(data);
  }catch{res.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log(origin+'/test-power4/'));
