'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const {profile,plan}=require('../werkstatt.berater.js');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const data=JSON.parse(read('preisdaten.json'));
const embedded=JSON.parse(read('preisradar.html').match(/<script id="price-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.deepEqual(data,embedded,'Price radar data must match external JSON');
const points=data.panels.flatMap(panel=>panel.series.flatMap(s=>s.points));
const expected={'ddr5':468,'rtx-5090':8299,'rtx-5080':1849,'rtx-5070':890,'rx-9070-xt':919,'rx-9070':807,'rx-9060-xt-16-gb':573};
for(const s of data.panels.flatMap(p=>p.series)){
 const last=s.points.at(-1);
 if(Object.hasOwn(expected,s.id)){assert.equal(last.date,'2026-11-15');assert.equal(last.price,expected[s.id]);assert.match(last.source,/preisindex-november-2026$/);}
 for(let i=1;i<s.points.length;i++)assert.ok(s.points[i-1].date<s.points[i].date,'Unordered or duplicate price point: '+s.id);
}
assert.equal(points.length,258);
assert.equal(data.asOf,'2026-11-16');
assert.equal(profile({gpuLoad:'',budget:'',ram:'',unknown:'secret'}).gpuLoad,undefined);
assert.equal(profile({budget:'0'}).budget,0);
assert.equal(profile({gpuLoad:101}).gpuLoad,undefined);
assert.equal(profile({cpu:'  Intel  ',serial:'secret'}).cpu,'Intel');
assert.equal(profile({serial:'secret'}).serial,undefined);
assert.match(plan(profile({symptom:'none'})).findings[0],/Behalten/);
assert.match(plan(profile({goal:'gaming',gpuLoad:98})).findings[0],/GPU/);
assert.match(plan(profile({symptom:'ram'})).findings[0],/Arbeitsspeicher/);
assert.match(plan(profile({goal:'new'})).findings[0],/Plane zuerst/);
assert.ok(plan(profile({goal:'upgrade'})).missing.some(x=>x.includes('Netzteil')));
assert.ok(!read('werkstatt.html').includes('href="pc-scan.ps1"'),'No executable download offered');
console.log('PC workshop: price data and local rules passed');
