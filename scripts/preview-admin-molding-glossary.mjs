import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

// Local-only, synthetic preview. No upstream forwarding, cookies, database or production config.
const host=process.env.TTK_TEST_HOST||'127.0.0.1';
const port=Number(process.env.TTK_TEST_PORT||8787);
const stamp=Math.floor(Date.now()/1000);
const sample=(language,title,body,more={})=>({
  id:randomUUID(),language,title,body,category:'molding',nick:'Fiktives Beispiel',
  thread:'',eligible:1,submitted:stamp,published:null,children:0,...more
});
let rows=[
  sample('en','NRV and check ring','The melt cushion varies. Check the screw and barrel wear before considering barrel relining.'),
  sample('zh','残余料垫波动','止逆阀、止逆环及保压压力是否正常？热流道分流板需要检查。'),
  sample('de','Heißkanal und Nachdruck','Die Rückstromsperre, Schmelzepolster und Staudruck vergleichen.'),
  sample('en','','Check safety gate and ejector pins.',{thread:'ttk-molding',parent:'Fiktives Thema'}),
  sample('en','A general question','No known technical words.'),
  sample('en','Hardware screw','This is a non-molding example.',{category:'pc'}),
  sample('en','Synthetic published topic','The holding pressure varies. Check ring and hot runner.',{published:stamp})
];
let authorized=true;
const files=new Map([
  ['/admin/',['admin/index.html','text/html']],
  ['/admin/index.html',['admin/index.html','text/html']],
  ['/admin/review.css',['admin/review.css','text/css']],
  ['/admin/review.mjs',['admin/review.mjs','text/javascript']],
  ['/admin/molding-glossary.mjs',['admin/molding-glossary.mjs','text/javascript']],
  ['/forum/words.mjs',['forum/words.mjs','text/javascript']]
]);
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow',
  'Content-Security-Policy':"default-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
const reply=(res,status,data)=>res.writeHead(status,{...headers,'Content-Type':'application/json'}).end(JSON.stringify(data));
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/')return res.writeHead(302,{Location:'/admin/'}).end();
  if(req.method==='GET'&&files.has(path)){
    const [file,mime]=files.get(path);
    let bytes=readFileSync(new URL('../'+file,import.meta.url));
    if(file.endsWith('.html'))bytes=bytes.toString().replace('>Admin Center</div>','>Admin Center · NUR TESTDATEN</div>');
    return res.writeHead(200,{...headers,'Content-Type':mime+'; charset=utf-8'}).end(bytes);
  }
  if(path!=='/api/forum-admin'||req.method!=='POST'||req.headers['x-ttk-review']!=='1'||
      req.headers['content-type']!=='application/json')return reply(res,404,{});
  let raw='';
  try{
    for await(const chunk of req){raw+=chunk;if(raw.length>1024)return reply(res,400,{})}
    const data=JSON.parse(raw);
    if(!authorized)return reply(res,401,{});
    if(data.action==='list'){
      const pending=rows.filter(r=>!r.published),live=rows.filter(r=>r.published);
      const offset=(data.page-1)*20;
      return reply(res,200,{pending:pending.length,live:live.length,items:(data.live?live:pending).slice(offset,offset+20)});
    }
    if(data.action==='logout'){authorized=false;return reply(res,200,{ok:true})}
    const post=rows.find(r=>r.id===data.id);
    if(!post)return reply(res,409,{});
    if(data.action==='approve'&&!post.published){post.published=Math.floor(Date.now()/1000);return reply(res,200,{ok:true})}
    if((data.action==='reject'&&!post.published)||(data.action==='remove'&&post.published)){
      rows=rows.filter(r=>r!==post);return reply(res,200,{ok:true});
    }
    return reply(res,400,{});
  }catch{return reply(res,400,{})}
});
server.listen(port,host,()=>{
  console.log('SYNTHETIC TEST ONLY · http://'+host+':'+server.address().port+'/admin/');
  console.log('No real forum posts or production access. Restart to reset demo data / logout.');
  if(host!=='127.0.0.1'&&host!=='localhost')console.log('LAN mode: anyone on the reachable network can see these synthetic fixtures. Stop after testing.');
});
