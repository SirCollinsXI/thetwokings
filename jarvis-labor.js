'use strict';
const el=id=>document.getElementById(id);
const languages=['de','en','zh'];
const query=new URLSearchParams(location.search);
let lang=languages.includes(query.get('lang'))?query.get('lang'):'de',step=0,selected='case';
const t=s=>s.split('|')[languages.indexOf(lang)];
const parts={
 case:['Gehäuse|Chassis|机箱','Offener Desktop auf der Werkbank · 300 mm Kartenfreiraum, drei freie Slotblenden.|Open desktop on the bench · 300 mm clearance, three free rear slots.|开放式机箱 · 显卡限长 300 mm，三个可用槽位。'],
 board:['Mainboard|Motherboard|主板','Beispiel-CPU ohne integrierte Grafik. Der Monitoranschluss am Mainboard liefert hier kein Bild.|This CPU has no integrated graphics. The motherboard display output has no signal.|本机 CPU 无核显，主板视频接口没有信号。'],
 slot:['PCIe-Steckplatz|PCIe slot|PCIe 插槽','Langer x16-Steckplatz mit Halteclip am Ende.|Long x16 slot with a retaining clip at the end.|长 x16 插槽，末端带锁扣。'],
 old:['Alte Grafikkarte|Original GPU|原显卡','Zwei Lüfter · 198 mm · zwei Slots · ein 8-Pin-Anschluss.|Two fans · 198 mm · two slots · one 8-pin connector.|双风扇 · 198 mm · 双槽 · 单 8 针供电。'],
 new:['Ersatzkarte|Replacement GPU|替换显卡','Drei Lüfter · 278 mm · drei Slots · ein 8-Pin-Anschluss. Übungsnetzteil für diese Karte ausgelegt.|Three fans · 278 mm · three slots · one 8-pin connector. The training PSU is sized for this GPU.|三风扇 · 278 mm · 三槽 · 单 8 针。练习电源满足要求。'],
 power:['GPU-Stromkabel|GPU power lead|显卡电源线','Das Übungsnetzteil hat einen passenden PCIe-6+2-Pin-Stecker.|The training PSU has a matching PCIe 6+2-pin connector.|练习电源有匹配的 PCIe 6+2 针插头。'],
 monitor:['Monitor|Monitor|显示器','27″ · 2560 × 1440 · 144 Hz · IPS · DisplayPort. Folge dem goldfarbenen Signalkabel.|27″ · 2560 × 1440 · 144 Hz · IPS · DisplayPort. Trace the gold signal cable.|27 英寸 · 2560 × 1440 · 144 Hz · IPS · DisplayPort。沿金色信号线查看接口。']
};
// The first action is correct; render in alternating positions.
const tasks=[
 ['PC zum Umbau vorbereiten|Prepare the PC|准备更换显卡','Die Seitenwand ist offen. Wie bereitest du den Rechner vor?|The side panel is open. What comes first?|侧板已打开。第一步是什么？','Herunterfahren und Netzstecker ziehen|Shut down and unplug|关机并拔下电源插头','In den Ruhemodus wechseln|Enter sleep mode|进入睡眠模式','Im Ruhemodus bleibt der Rechner mit dem Stromnetz verbunden.|Sleep leaves the PC connected to mains power.|睡眠模式仍与电源连接。','case'],
 ['Stromanschluss lösen|Disconnect GPU power|断开显卡供电','Die alte Karte hat einen eigenen Stromanschluss.|The original GPU has its own power connector.|原显卡有独立的电源接口。','Rastnase drücken und Stecker lösen|Release the latch and unplug|按住卡扣并拔下插头','An den Kabeladern ziehen|Pull on the wires|拉扯导线','Greife den Stecker am Gehäuse und löse seine Rastnase.|Hold the connector housing and release its latch.|握住插头外壳并松开卡扣。','power'],
 ['Halterung am Heck lösen|Release the rear bracket|松开尾部挡板','Die Karte sitzt am Gehäuse und im Steckplatz fest.|The case bracket and slot both hold the card.|显卡固定在机箱和插槽上。','Karte stützen und Halteschrauben lösen|Support card and undo bracket screws|托住显卡并松开固定螺钉','Lüfter abschrauben|Remove the fans|拆下风扇','Die Lüfterschrauben gehören zum Kühler. Suche die Slotblende.|Fan screws secure the cooler. Find the rear bracket.|风扇螺钉用于固定散热器。请找机箱挡板。','old'],
 ['Alte Karte herausnehmen|Remove the old card|取出原显卡','Am Ende des PCIe-Steckplatzes hält ein Clip die Karte.|A clip at the end of the PCIe slot retains the card.|PCIe 插槽末端有锁扣。','Clip entriegeln und Karte gerade herausheben|Release clip and lift the card straight out|解锁并垂直取出显卡','Karte seitlich heraushebeln|Lever the card sideways|向侧面撬起显卡','Seitliche Belastung kann den Steckplatz beschädigen.|Sideways force can damage the slot.|侧向用力可能损坏插槽。','slot'],
 ['Passt die Ersatzkarte?|Will the replacement fit?|替换显卡能装下吗？','278 mm Länge, drei Slots, 8-Pin. Das Gehäuse bietet 300 mm und drei Slots. Der passende Stromstecker liegt bereit.|278 mm, three slots, 8-pin. The case offers 300 mm and three slots. Matching power is available.|卡长 278 mm，占三槽，8 针供电。机箱限长 300 mm，有三槽和匹配的供电插头。','Ja · ausrichten und in x16 einsetzen|Yes · align and seat in x16|能 · 对准并插入 x16 插槽','Nein · Länge überschritten|No · too long|不能 · 显卡过长','300 minus 278 ergibt 22 mm Reserve.|300 minus 278 leaves 22 mm.|300 减 278，还剩 22 mm。','new'],
 ['Karte am Gehäuse sichern|Secure the new card|固定新显卡','Die Ersatzkarte sitzt im Steckplatz.|The new card is seated in the slot.|新显卡已插入插槽。','Slotblende verschrauben|Fasten the bracket|拧紧挡板螺钉','Nur am Clip hängen lassen|Leave it on the slot clip alone|只靠插槽锁扣固定','Die Slotblende stützt die Karte am Gehäuse ab.|The rear bracket supports the card at the case.|尾部挡板将显卡固定在机箱上。','new'],
 ['Stromversorgung anschließen|Connect power|接上供电','Welcher Stecker gehört an die Ersatzkarte?|Which plug fits this GPU?|哪个插头用于这张显卡？','PCIe 6+2-Pin anschließen|Connect PCIe 6+2-pin|连接 PCIe 6+2 针','CPU 4+4-Pin verwenden|Use the CPU 4+4-pin|使用 CPU 4+4 针','Der CPU-Stecker gehört zum Mainboard. Prüfe die PCIe-Kennzeichnung.|The CPU connector feeds the motherboard. Look for the PCIe label.|CPU 插头用于主板。请找 PCIe 标记。','power'],
 ['Erster Start|First boot|首次开机','Karte und Stromstecker sind befestigt. Das Monitorkabel steckt noch am alten Anschluss.|The card and power plug are secure. The monitor cable is still in its original port.|显卡和供电已固定，显示器信号线仍在原接口。','Netz anschließen und PC starten|Reconnect mains and start|接通电源并开机','Weitere Karte einbauen|Install another GPU|再安装一张显卡','Teste zuerst den vorhandenen Aufbau.|Test this configuration first.|先测试当前配置。','monitor'],
 ['Warum bleibt das Bild schwarz?|Why is the screen black?|为什么仍然黑屏？','Der PC läuft. Untersuche das goldene Kabel und die Beispiel-CPU. Welchen Anschluss wählst du?|The PC is running. Inspect the gold cable and the CPU. Which port do you choose?|电脑已启动。检查金色信号线和 CPU，应该使用哪个接口？','DisplayPort an der Grafikkarte|DisplayPort on the GPU|显卡上的 DisplayPort','DisplayPort am Mainboard|DisplayPort on the motherboard|主板上的 DisplayPort','Diese CPU hat keine integrierte Grafik. Am Mainboard fehlt deshalb das Bildsignal.|This CPU has no integrated graphics, so its board output has no signal.|这颗 CPU 没有核显，因此主板接口没有信号。','monitor']
];
const model=makeBench(el('model'),select);
function select(id){selected=id;el('part').textContent=t(parts[id][0]);el('spec').textContent=t(parts[id][1]);for(const b of el('parts').children)b.setAttribute('aria-pressed',String(b.dataset.part===id));model.state(step,id)}
function button(text,action){const b=document.createElement('button');b.textContent=t(text);b.onclick=action;return b}
function render(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':lang;el('lang').value=lang;el('back').href='werkstatt.html?lang='+lang;
 el('title').textContent=t('Neue Grafikkarte, schwarzer Bildschirm.|New graphics card, black screen.|换了新显卡，屏幕却一片漆黑。');document.title='JARVIS · '+el('title').textContent;
 el('lesson').textContent=t('GPU-MONTAGE|GPU INSTALLATION|显卡安装');el('inspectTitle').textContent=t('Bauteil untersuchen|Inspect a component|查看部件');
 el('restart').textContent=t('Von vorn beginnen|Start over|重新开始');el('back').textContent=t('← JARVIS PC-Werkstatt|← JARVIS PC Workshop|← JARVIS 电脑工坊');
 for(const [id,s] of Object.entries({rotateL:'Links drehen|Rotate left|向左旋转',rotateR:'Rechts drehen|Rotate right|向右旋转',zoom:'Zoom wechseln|Change zoom|切换缩放',resetView:'Ansicht zurücksetzen|Reset view|重置视角',model:'Drehbares PC-Modell|Rotatable PC model|可旋转电脑模型'}))el(id).setAttribute('aria-label',t(s));
 el('parts').replaceChildren();for(const [id,[name]] of Object.entries(parts)){const b=button(name,()=>select(id));b.dataset.part=id;el('parts').append(b)}
 el('result').textContent='';el('actions').replaceChildren();el('progress').value=step;el('count').textContent=Math.min(step+1,9)+' / 9';
 if(step<9){const [title,desc,yes,no,hint]=tasks[step];el('task').textContent=t(title);el('desc').textContent=t(desc);
 const ok=button(yes,()=>{step++;selected=step<9?tasks[step][5]:'monitor';render();el('task').focus()});
 const bad=button(no,()=>{el('result').textContent=t(hint)});
 el('actions').append(...(step%2?[bad,ok]:[ok,bad]));
 }else{el('task').textContent=t('Bildsignal erkannt|Display signal detected|检测到显示信号');el('desc').textContent=t('Die Ersatzkarte liefert das Bild über ihren eigenen DisplayPort. Mainboard, Netzteil und Monitor konntest du weiterverwenden.|The replacement GPU sends video through its own DisplayPort. You kept the motherboard, PSU and monitor.|替换显卡通过自己的 DisplayPort 输出画面。主板、电源和显示器均可继续使用。')}
 select(selected);
}
el('task').tabIndex=-1;el('restart').onclick=()=>{step=0;selected='case';model.home();render()};
el('rotateL').onclick=()=>model.turn(-.3);el('rotateR').onclick=()=>model.turn(.3);el('zoom').onclick=()=>model.zoom();el('resetView').onclick=()=>model.home();
el('lang').onchange=e=>{lang=e.target.value;const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u);render()};
render();
