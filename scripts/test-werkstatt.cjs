'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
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
assert.equal(points.length,446);
assert.equal(data.asOf,'2026-12-02');
const fixed=data.panels.find(p=>p.id==='fixed-memory');
assert.equal(fixed.series.length,4);
const lastValues=[554.99,227,191.46,369.99];
for(let i=0;i<fixed.series.length;i++){
 const pts=fixed.series[i].points;
 assert.equal(pts.length,47);assert.equal(pts[0].date,'2023-01-01');assert.equal(pts[0].value,100);
 assert.equal(pts.at(-1).date,'2026-11-01');assert.equal(pts.at(-1).price,lastValues[i]);
 assert.ok(pts.every(p=>p.unit==='USD'&&p.stat==='median'&&p.nSamples>=5&&p.source==='https://memradar.com/build-cost/'));
}
assert.ok(data.panels.find(p=>p.id==='history').series.every(s=>s.points.at(-1).date==='2026-09-01'),'Stanford archive must remain separate');
assert.ok(read('preisradar.html').includes('deutsche Preisstichproben bis 15.11.2026'));
// HTML and its translation dictionary must change URL together for returning visitors.
const i18nVersion=createHash('sha256').update(read('hardware-i18n.js'),'utf8').digest('hex').slice(0,12);
for(const page of ['preisradar.html','werkstatt.html']) {
 const i18nScripts=[...read(page).matchAll(/<script\b[^>]*\bsrc=["'](hardware-i18n\.js(?:\?[^"']*)?)["']/g)].map(match=>match[1]);
 assert.deepEqual(i18nScripts,['hardware-i18n.js?v='+i18nVersion],page+': translation script must use its current content hash');
 assert.ok(read(page).includes('20261125-13321.html'));
 assert.ok(read(page).includes('20261125-13320.html'));
 assert.ok(read(page).includes('20261127-13327.html'));
}
// Market review is dated separately from unchanged observation data.
const outlookEntries=[["Marktausblick · Stand 07.12.2026","Market outlook · as of 7 Dec 2026","市场展望 · 截至2026年12月7日"],["DDR4 und DDR5: Der Wechsel von älteren Fertigungslinien begrenzt das DDR4-Angebot. Bei DDR5 konkurrieren PC-Module mit Server-DRAM um Fertigungskapazität. TrendForce meldete am 01.12. für Q3 2026 einen Anstieg des DRAM-Branchenumsatzes um 24,5 % gegenüber Q2; zusätzliche Serverbestellungen trieben die Nachfrage. Für Q4 erwartet TrendForce bei konventionellem DRAM einen Vertragspreisanstieg von 10–15 %, nicht bei jedem RAM-Kit. Im Basisszenario bleibt DRAM 2027 knapp, die Preissteigerungen lassen nach; eine Stabilisierung in H2 2027 und Rückgänge 2028 sind möglich.","DDR4 and DDR5: The transition away from older production lines constrains DDR4 supply. PC DDR5 competes with server DRAM for manufacturing capacity. On 1 Dec, TrendForce reported a 24.5% increase in Q3 2026 DRAM industry revenue versus Q2, driven by additional server orders. Its Q4 forecast is a 10–15% rise in conventional DRAM contract prices, not in every RAM kit. In the base case, DRAM remains tight in 2027 but price increases slow; stabilization in H2 2027 and declines in 2028 are possible.","DDR4 与 DDR5：旧产线转型限制 DDR4 供应，PC DDR5 与服务器 DRAM 竞争制造产能。TrendForce 于12月1日公布，2026年第三季度 DRAM 产业营收环比增长24.5%，服务器追加订单推动需求。预计第四季度一般型 DRAM 合约价环比上涨10–15%，并非每款内存套装的涨幅。基础情境下，2027年 DRAM 供应仍偏紧但涨幅收敛，下半年可能趋稳，2028年可能回落。"],["NAND / SSD: Am 02.12. meldete TrendForce für die fünf größten börsennotierten NAND-Anbieter zusammen 25,2 % mehr Umsatz in Q3 2026 als in Q2. KI-Inferenz stützt insbesondere Enterprise-SSDs mit TLC und QLC. Der Ausblick vom 03.12. erwartet dennoch 2027 eine Entspannung durch steigende Bit-Produktion und schwache Verbraucherbestellungen; NAND-Vertragspreise könnten sinken. Das ist keine Garantie für günstigere NVMe-Ladenpreise zu einem bestimmten Termin.","NAND / SSD: On 2 Dec, TrendForce reported combined Q3 2026 revenue growth of 25.2% versus Q2 for the five largest publicly listed NAND suppliers. AI inference supports enterprise TLC and QLC SSD demand in particular. Its 3 Dec outlook nevertheless expects supply to ease in 2027 as bit output grows and consumer orders weaken; NAND contract prices could fall. This does not guarantee cheaper retail NVMe drives by a specific date.","NAND / SSD：TrendForce 于12月2日公布，2026年第三季度全球前五大上市 NAND 厂商合计营收环比增长25.2%。AI 推理尤其支撑企业级 TLC 与 QLC SSD 需求。12月3日展望仍预计2027年位元产量增长、消费订单疲弱，供应趋松，NAND 合约价可能下跌，但不保证某个日期的 NVMe 零售价下降。"],["HBM: Der Bericht vom 02.12.2026 erwartet weiterhin hohe Nachfrage und knappe HBM4-Versorgung im Jahr 2027. HBM ist kein öffentlich gehandelter PC-Speicher; Analystenschätzungen sind keine Endkundenpreise.","HBM: The 2 Dec 2026 report expects strong demand and tight HBM4 supply in 2027. HBM is not publicly traded PC memory; analyst estimates are not consumer prices.","HBM：2026年12月2日报告预计2027年需求仍强劲，HBM4 供应偏紧。HBM 并非公开交易的 PC 内存，分析机构估值并非消费零售价。"],["KI-Nachfrage und GPUs: Am 04.12. senkte TrendForce die Prognose für das weltweite AI-Server-Auslieferungswachstum 2027 von 36 % auf rund 30 %; für 2028 erwartet es rund 10 %. Exportbeschränkungen, Investitionsrisiken und fehlende Komponenten können den Ausbau bremsen. Für GPU-Beschleuniger erwartet TrendForce 2027 rund 30 % mehr Auslieferungen. Daraus lässt sich kein konkreter Gaming-GPU-Preis ableiten.","AI demand and GPUs: On 4 Dec, TrendForce lowered its 2027 global AI server shipment growth forecast from 36% to about 30%; it expects about 10% in 2028. Export restrictions, investment risks and component shortages could slow expansion. For GPU accelerators, TrendForce expects roughly 30% shipment growth in 2027. This does not predict specific gaming GPU prices.","AI 需求与 GPU：12月4日，TrendForce 将2027年全球 AI 服务器出货增长预测由36%下调至约30%，预计2028年约为10%。出口限制、投资风险及组件短缺可能拖慢建设。预计2027年 GPU 加速器出货量增长约30%，不能据此推导具体游戏显卡价格。"],["Marktprüfung 07.12.2026: Die 446 historischen Datensätze bleiben unverändert. Deutsche Stichproben bis 15.11.2026, US-Monatsmediane bis November 2026, Stanford-Archiv bis September 2026. Die Stanford-CSV ist wieder abrufbar; neue Daten und ihre Weiterverwendungsrechte werden vor einer Übernahme geprüft. Dezember ist noch nicht abgeschlossen. Keine Prüfung der Erreichbarkeit aus Festlandchina.","Market review 7 Dec 2026: The 446 historical records remain unchanged. German samples through 15 Nov 2026, US monthly medians through November 2026, Stanford archive through September 2026. The Stanford CSV is accessible again; new data and their reuse permissions will be checked before import. December is incomplete. Accessibility from mainland China has not been tested.","2026年12月7日市场核查：446条历史记录保持不变。德国采样截至11月15日，美国月度中位数截至11月，Stanford 档案截至9月。Stanford CSV 已恢复可获取；导入前将核实新增数据及其再使用权限。12月尚未结束。未测试中国大陆访问情况。"]];
const getOutlook=page=>read(page).match(/<div class="market-summary">[\s\S]*?<\/div>/)[0];
assert.equal(getOutlook('preisradar.html'),getOutlook('werkstatt.html'));
for(const [de,en,zh] of outlookEntries){
 assert.ok(getOutlook('preisradar.html').includes(de));
 for(const locale of [de,en,zh])assert.ok(read('hardware-i18n.js').includes(locale));
}
for(const url of ["https://www.trendforce.com/presscenter/news/20261201-13333.html","https://www.trendforce.cn/presscenter/news/20261201-13332.html","https://www.trendforce.com/presscenter/news/20261202-13336.html","https://www.trendforce.cn/presscenter/news/20261202-13335.html","https://www.trendforce.com/presscenter/news/20261204-13338.html","https://www.trendforce.cn/presscenter/news/20261204-13339.html","https://www.trendforce.cn/research/download/RP261203MZ","https://www.trendforce.com/presscenter/news/20261207-13341.html","https://www.trendforce.cn/presscenter/news/20261207-13342.html"])assert.ok(getOutlook('preisradar.html').includes(url));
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
const workshop=read('werkstatt.html');
assert.match(workshop, /href="pc-scan\.ps1" download="pc-scan\.ps1"/);
assert.match(workshop, /id="system-file"[^>]+\.json,\.xml/);
assert.match(read('pc-scan.ps1'), /FileMode\]::CreateNew/);
assert.doesNotMatch(read('pc-scan.ps1'), /(?:Invoke-WebRequest|Invoke-RestMethod|ExecutionPolicy|Set-ExecutionPolicy|Unblock-File|Start-Process)/i);
require('./test-preisradar-i18n.cjs');
console.log('PC workshop: price data and local rules passed');
