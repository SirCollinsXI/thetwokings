import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {seedFeed} from '../fundstuecke-katalog.mjs';
const publishedDiscoveries = new Set(seedFeed('de').items.map(item => '/fundstuecke/' + item.id));
const root=fileURLToPath(new URL('../',import.meta.url));
for(const file of fs.readdirSync(root)){
 if(file.endsWith('.js'))new vm.Script(fs.readFileSync(path.join(root,file),'utf8'),{filename:file});
 if(!file.endsWith('.html'))continue;
 const html=fs.readFileSync(path.join(root,file),'utf8');
 for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/type=["']application\/json/.test(m[1]))JSON.parse(m[2]);else new vm.Script(m[2],{filename:file});
 }
 for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const link=m[1].split(/[?#]/)[0];if(!link||link.includes(':')||link.startsWith('//')||link.includes('+')||link.includes('${'))continue;
  const target = path.join(root, link);
  const servedByPages = fs.existsSync(target) || fs.existsSync(target + '.html');
  const publicFunction = link.startsWith('/api/') && fs.existsSync(path.join(root, 'functions', link + '.js'));
  const publishedDiscovery = publishedDiscoveries.has(link) && fs.existsSync(path.join(root, 'functions/fundstuecke/[id].js'));
  if (!servedByPages && !publicFunction && !publishedDiscovery) throw Error(file + ' missing ' + link);
 }
}
const data=JSON.parse(fs.readFileSync(path.join(root,'preisdaten.json'),'utf8'));
const points=data.panels.flatMap(p=>p.series.flatMap(s=>s.points));
if(points.length<251)throw Error('Historical price observations were lost');
const embedded=fs.readFileSync(path.join(root,'preisradar.html'),'utf8').match(/<script id="price-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
if(!embedded||JSON.stringify(data)!==JSON.stringify(JSON.parse(embedded)))throw Error('Embedded and external price data differ');
for(const panel of data.panels)for(const series of panel.series){
 const dates=new Set();
 for(const p of series.points){
  if(dates.has(p.date)||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Number.isFinite(p.price)||p.price<=0||!/^https:\/\//.test(p.source))throw Error('Invalid or duplicate observation in '+series.id);
  dates.add(p.date);
 }
}
if(/supabase|submit-score|fetch\(/i.test(fs.readFileSync(path.join(root,'piratenjagd.js'),'utf8')))throw Error('Unexpected network code in new game');
console.log('Scripts, JSON, local links and '+points.length+' price observations verified.');
