// A fixed catalogue of public experiments. DE, EN and 中文 share the same routes.
// A concept may link to reading material, but never gets a launch action.
window.ttkDevelopment = (() => {
  'use strict';
  const pages = (build, path) => 'https://' + build + '.wuesten-bogen-app.pages.dev' + path;
  const island = '/prototypes/inselwacht/';
  const farm = '/wilde-blutlinien/';
  const classic = [
    ['/wuestenbogen', ['Wüstenbogen · Zeitprüfung', 'Desert archery · Time trial', '沙漠射箭 · 计时赛']],
    ['/bogen', ['Wüstenbogen · 10 Level', 'Desert archery · 10 levels', '沙漠射箭 · 10 关']],
    ['/piratenjagd', ['Piratenjagd · Drei Fänge', 'Pirate hunt · Three catches', '海盗追捕 · 三次捕获']],
    ['/deck-frei', ['Deck frei! · Gatter und Netze', 'Clear the deck! · Gates and nets', '清理甲板 · 围栏和网']],
    ['/trex', ['Piratenjagd · Zehn Level', 'Pirate hunt · Ten levels', '海盗追捕 · 十关冒险']],
    ['/inselpfad', ['Dino-Kurier · Gezeitenpost', 'Dino Courier · Tidal mail', '恐龙信使 · 潮汐邮路']],
    ['/faehrpost/?mission=zwei-briefe', ['Fährpost · Zwei Briefe', 'Ferry post · Two letters', '渡轮邮递 · 两封信']],
    ['/aussenriff?route=land', ['Außenriff · Hafentor', 'Outer reef · Harbour gate', '外礁 · 港口大门']],
    ['/aussenriff?route=bridge', ['Außenriff · Schwimmbrücke', 'Outer reef · Floating bridge', '外礁 · 浮桥']],
    ['/ballonfaehre', ['Ballonfähre', 'Balloon ferry', '气球渡船']],
    ['/dosenkai', ['Dosenkai', 'Tin can quay', '罐头码头']],
    ['/hinter-der-mauer', ['Hinter der Mauer', 'Behind the wall', '墙的另一边']],
    ['/tor-der-balliste', ['Tor der Balliste', 'Ballista gate', '弩炮之门']]
  ];
  const projects = [
    {
      id:'wehrgang', group:'prototypen', art:'wehrgang', kind:'game',
      title:['Inselwacht 3D · Der Wehrgang','Island Watch 3D · The wall walk','岛屿守卫 3D · 城墙通道'],
      keywords:'Brücke Stütze Kippbrücke Postauto Wanderer Dach Kippen Beschuss Fahrbahn Kanone Neigung Sensor Handy Bauplan Tilt',
      summary:['Oben wandern, unten fahren. Kannst du die Straße mit dem Dach des Postautos überbrücken?', 'A hiker above, a van below. Can the roof of the mail van bridge the gap?', '上面走人，下面通车。能用邮车车顶搭桥吗？'],
      try:['Vom blauen Turm zur roten Fahne und mit dem Postauto durch die Gasse. Tippe auf die Felder, um zu bauen. Ziehen dreht die Insel. Über das Raster baust du von oben.', 'Lead the hiker from the blue tower to the red flag and guide the van through the lane. Tap to build, drag to orbit and press the grid for a top view.', '行人从蓝塔走到红旗，邮车穿过道路。点格子建造，拖动旋转，点网格按钮切换俯视。'],
      note:['24 Taler, zwei Ziele und bis zu drei Kronen. Die Reihenfolge bestimmst du. Das Spiel läuft auf Deutsch mit WebGL 2.', '24 coins, two goals and up to three crowns. Choose the order. German controls and WebGL 2.', '24 枚金币，两个目标，最多三顶王冠。顺序自选。游戏为德语，需要 WebGL 2。'],
      sequenceHeading:['Drei Wege zum Ausprobieren','Three things to try','三种玩法'],
      sequence:[
        [['Das Dach','The roof','车顶'],['Setze eine Stufe an den roten Turm. Parke das Auto, schick den Wanderer los und fahre dann durch.', 'Add a step by the red tower. Park the van, send the hiker across, then drive through.', '在红塔旁放一级台阶。先停车，让行人走过去，再让车通过。']],
        [['Der kippende Turm','The tipping tower','倾倒的高塔'],['Setze vier Steine auf die vorhandene Erde. Wähle „Kippen“ und tippe den Turm an. Oder wähle „Handy neigen“, erlaube den Sensor, halte das Handy kurz ruhig und neige es in Pfeilrichtung.', 'Stack four stone blocks on the starting block. Choose Kippen and tap the stack. For tilt control, tap Handy neigen, grant access, hold still, then tilt in the direction of the arrow.', '在起始土块上再放四块石头。选 Kippen 并点塔。也可以点 Handy neigen 并授权，稍等片刻，再按箭头方向倾斜手机。']],
        [['Der Schuss','The cannon','炮击'],['Feuere vor dem Start auf die linke Stütze. Prüfe, ob die Post unter dem Steg noch Platz hat.', 'Fire at the left support before either traveller moves. Is there still room underneath?', '出发前先轰击左侧桥墩。看看邮车还能不能从下面穿过。']]
      ],
      url:'/prototypes/wehrgang/', action:'play',
      links:[
        ['/prototypes/wehrgang/#plan=AABYEiHqKyN6mV',['Turm bereit · Handyneigung testen','Tower ready · Try tilt control','塔已就绪 · 体验重力感应']],
        ['/prototypes/wehrgang/#plan=AABYBojX',['Dachweg · Jetzt parken','Roof route · Park the van','屋顶路线 · 停车']],
        ['/prototypes/wehrgang/#plan=AABYBoEgEwHrHzH6P-',['Zwei Stützen · Beschuss testen','Two supports · Test the cannon','双桥墩 · 测试炮击']]
      ]
    },
    {
      id:'dino-kueste', group:'prototypen', art:'kueste', kind:'game',
      title:['Das letzte Ei · Smaragdküste','The Last Egg · Emerald Coast','最后一枚蛋 · 翡翠海岸'],
      keywords:'Dino-Ritt 3D Dinosaurier Mira Triceratops Reiten Federung Balance Handy neigen Kippfunktion Ragdoll Küste Vertrauen Eierschale Leuchtturm',
      summary:['200 Meter bis zum Leuchtturm. Bring mit Mira das letzte Ei über die Holzbrücke. Hält die Schale bis zum Ziel?', 'The lighthouse is 200 metres away. Ride Mira across the wooden bridge. Can you keep the last egg intact?', '灯塔就在 200 米外。骑着米拉过木桥，你能让最后一枚蛋完好抵达吗？'],
      try:['Hol das Ei beim Nest nach 12 Metern ab. Mit dem linken Stick lenkst du und bestimmst das Tempo. Zieh über die Landschaft oder neige dein Handy, um dich in die Kurve zu legen.', 'Pick up the egg at the nest 12 metres in. Use the left stick for speed and steering. Drag on the scenery or tilt your phone to lean into turns.', '在 12 米处的巢里取蛋。用左侧摇杆控制方向和速度。拖动画面或倾斜手机来压弯。'],
      note:['Halte vor einer Bodenwelle „Aufstehen“ gedrückt und lass beim Landen los. Rutschst du ab, lehn dich zurück zum Sattel und halte „Fangen“.', 'Hold Rise before a bump and release as you land. If you slip, lean back towards the saddle and hold Catch.', '在颠簸前按住“起身”，落地时松开。若滑出鞍座，向鞍座倾斜并按住“抓住”。'],
      url:'/prototypes/dino-kueste/', action:'play',
      links:[['/prototypes/dino-ritt/?balance=1',['Dino-Ritt · Letzte 2D-Version v0.4','Dino Ride · Final 2D version v0.4','恐龙骑行 · 2D 最终版 v0.4']]]
    },
    {
      id:'m01', group:'prototypen', art:'m01', kind:'lab', title:['TTK M01 · WZ-Sicherung','TTK M01 · Mould protection','TTK M01 · 模具保护'],
      keywords:'Spritzguss Spritzgiessen Schutzzeit Kunststoff Maschine Werkzeugschliessen Wilson',
      summary:['Genügt eine Stufe mehr Kraft? Verfolge in zwei Kurven, wann das Werkzeug langsamer wird.', 'Is one more step enough? Trace the exact moment the mould slows down on two linked plots.', '驱动力只差一档吗？通过两条同步曲线找出模具减速的时刻。'],
      try:['Lade den Grenzfall. Erhöhe die Kraft im Modell von 39 auf 40. Vergleiche alle drei Läufe und wechsle dann zu erhöhter Reibung.', 'Load the borderline case. Raise model force from 39 to 40. Compare the three runs, then try higher friction.', '载入临界工况，把模型驱动力从 39 调到 40。比较三次运行，再试试摩擦增大的情况。'],
      note:['Die Werte gehören zur Lernsimulation. Sie sind keine Einstellwerte für echte Maschinen.', 'All values belong to the simulation. Do not use them as real machine settings.', '这些数值仅用于学习模拟，不能作为实际设备的设定值。'],
      url:pages('79f5ac73','/wilson-lernlabor/werkzeugschliessen?mode=control'), action:'test'
    },
    {
      id:'inselwacht-3d', group:'prototypen', art:'rex', kind:'game', title:['Inselwacht 3D · Rette das Ei','Island Watch 3D · Save the egg','岛屿守卫 3D · 守护恐龙蛋'],
      keywords:'T-Rex Nestschutz Vulkaninsel Dino Ei Zeitlupe Handy 3D Erde Eisen Stein Schwachstelle',
      summary:['Ein Ei, drei Angriffswege und 30 Taler. Wo wird der Rex deine Mauer treffen?', 'One egg, three approaches and 30 coins. Where will the T. rex hit your wall?', '一个蛋，三条进攻路线，30 枚金币。霸王龙会撞向哪里？'],
      try:['Tippe auf ein Feld zum Bauen und noch einmal zum Stapeln. Die Lupe zeigt die Baustelle von oben. Starte den Angriff und beobachte in Zeitlupe, wo der Rex durchkommt.', 'Tap a square to build and tap again to stack. Use the magnifier for a top view. Start the attack and replay it in slow motion to see where the wall gave way.', '点格子建造，再点一次叠高。用放大镜切换俯视图。开始进攻后，用慢动作观察霸王龙从哪里突破。'],
      note:['Der Rex wählt den schwächsten der drei goldenen Wege. Ein erster Sieg ist mit 26 Talern möglich. Die Mission läuft auf Deutsch und braucht WebGL 2.', 'The rex picks the weakest of three golden lanes. It is possible to win with 26 coins. German controls. WebGL 2 required.', '霸王龙会选三条金色路线中最薄弱的一条。用 26 枚金币也能获胜。游戏界面为德语，需要 WebGL 2。'],
      url:'/prototypes/inselwacht-3d/', action:'play'
    },
    {
      id:'inselwacht', group:'prototypen', art:'insel', kind:'game', title:['Inselwacht 2D','Island Watch 2D','岛屿守卫 2D'],
      keywords:'Vulkaninsel Rex Mauer Treppe Brücke Bruecke Auto Postauto Kanonenfloß Physik Dinosaurier Schutz Freie Fahrt Klettern Wanderer Beschuss A nach B',
      summary:['12 Prüfungen zum Verteidigen, 4 zum Überqueren. Erst hältst du den Wanderer auf, dann baust du ihm die Treppe.', '12 defences and 4 crossings. First stop the hiker, then build the stairs that get them across.', '12 关防守，4 关通行。先挡住徒步者，再为他搭一条能通过的阶梯。'],
      try:['Drei Blöcke übereinander halten den Wanderer auf. Später zählt, ob sich zwei Reihen gegen einen Triceratops oder eine Salve vom Floß abstützen. Unter „Level“ kannst du mit besserem Material zurückkehren.', 'Three stacked blocks stop the hiker. Later you need to brace rows against a Triceratops or cannon fire. Revisit earlier levels with better materials.', '叠三块就能拦住徒步者。之后要用相邻的墙抵御三角龙和炮击。解锁新材料后可以重玩前面的关卡。'],
      note:['Mit „Weiter“ übernimmst du deinen Bauplan für den Beschusstest. WebGL 2 erforderlich. Speichern ist freiwillig.', 'Choose Continue to carry your design into the next test under fire. Requires WebGL 2. Saving is optional.', '选择“继续”，把原方案带入下一关的炮击考验。需要 WebGL 2。存档可选。'],
      sequence:[
        [['Die Treppe','The stairs','阶梯'],['Baue einen Weg bis zur hohen Flagge. Zwei Stufen schafft der Wanderer, eine Wasserlücke hält ihn auf.', 'Build up to the high flag. The hiker can climb two steps but cannot cross open water.', '通往高处的旗帜。行人能爬两级台阶，但无法跨越水面。']],
        [['Nach dem Schuss','After the shot','炮击之后'],['Das Floß feuert vor dem ersten Schritt auf deine Treppe. Welche Stufe fehlt jetzt?', 'The raft fires on your stairs before the first step. Which step has gone missing?', '行人出发前，木筏会向楼梯开炮。哪一级台阶消失了？']],
        [['Inselpost','Island mail','岛上邮局'],['Jetzt muss das Postauto hinüber. Schon eine Stufe ist zu viel.', 'Now get the mail van across. Even one step is too much.', '轮到邮车过桥了，一级台阶都过不去。']],
        [['Doppelt hält?','Twice as strong?','双重保险？'],['Zwei Treffer, dieselbe Straße. Welcher einzelne Block verdient ein Upgrade?', 'Two hits on the same road. Which single block deserves an upgrade?', '同一段路挨两炮。你会加固哪一块？']]
      ],
      url:island, action:'play',
      links:[['/prototypes/inselwacht/?pfad=bruecke',['Freie Fahrt · Treppe und Brücke','Open road · Stairs and bridge','畅通无阻 · 楼梯与桥']]]
    },
    {
      id:'gezeitenbruch', group:'prototypen', art:'hafen', kind:'game', title:['Gezeitenbruch','Gezeitenbruch','潮汐港'],
      keywords:'Hafen Pixel Jump Run Leuchtturm Fähre Ebbe Flut Gezeiten Kiste Bestlauf Schatten',
      summary:['Ein Paket, zwei Wege zum Leuchtturm. Nimm bei Ebbe die Pfähle oder erwische bei Flut die Fähre.', 'One parcel, two routes. Hop across the posts at low tide or catch the ferry at high tide.', '同一个包裹，两条通往灯塔的路。退潮跳木桩，涨潮赶渡轮。'],
      try:['Laufen und Springen gehen gleichzeitig. Bei Flut hilft dir die Kiste aufs Schiff. Nach der ersten Lieferung kannst du gegen deinen eigenen Schatten antreten.', 'Run and jump at the same time. Use the crate to board at high tide. After delivering, race your own ghost.', '可以边跑边跳。涨潮时踩箱子登船。送达后可挑战自己的影子。'],
      note:['Der Bestlauf gilt für den gewählten Weg und bleibt bis zum Neuladen erhalten.', 'The ghost belongs to this route and lasts until the page reloads.', '每条路线单独保存最佳记录，刷新页面后清除。'],
      url:'/prototypes/gezeitenbruch-mobile/Gezeitenbruch', action:'play'
    },
    {
      id:'hof', group:'prototypen', art:'hof', kind:'game', title:['Wilde Blutlinien · Hof am Deich','Wild Bloodlines · Dyke Farm','野性血脉 · 堤边牧场'],
      keywords:'Kühe Kuh Holstein Zucht Genetik Stall Rinder Herdbuch',
      summary:['Erkunde den 3D-Hof, lies den Stammbaum und entscheide, welcher Bulle zur nächsten Generation passt.', 'Walk around the 3D farm, trace the pedigree and choose a bull for the next generation.', '探索 3D 农场，查看家谱，为下一代挑选合适的公牛。'],
      try:['Du hast sieben Taler für drei Anpaarungen. Schafft die dritte Tochter bei Milchtyp, Körper, Fundament und Euter jeweils mindestens 84 Punkte?', 'Spend seven coins on three matings. Can the third daughter reach 84 each for dairy type, body, feet and legs, and udder?', '用七枚金币完成三次配种。第三代母牛的乳用特征、体躯、肢蹄和乳房能否都达到 84 分？'],
      note:['Die erste Zuchtansicht findest du im Brainstorming. Ein Neuladen beginnt hier eine neue Runde.', 'Find the first breeding study in Brainstorming. Reloading starts a new round.', '最初的育种试验在头脑风暴区。刷新页面会重新开始。'],
      url:farm+'hof/', action:'play'
    },
    {
      id:'dorf', group:'prototypen', art:'dorf', kind:'game', title:['Inselwirtschaft','Island economy','岛屿经济'],
      keywords:'Holzfäller Holz Dorf Bewohner Kreislaufwirtschaft Dino Insel Wiederaufbau Schiff Maurer Zimmerer Mauer Wald Aufforsten Wiederaufforstung Försterin Jungbaum Anpflanzen',
      summary:['Ein Baum fällt, zwei Stämme fahren zum Dorf. Wer pflanzt den nächsten Baum, wenn die Häuser wieder aufgebaut sind?', 'One tree falls and two logs sail to the village. Who plants the next tree while the houses are rebuilt?', '一棵树倒下，两根原木运往村庄。村民重建房屋时，谁来种下一棵树？'],
      try:['Schalte „Aufforsten“ aus und löse Schäden aus. Sobald das Holz knapp wird, lass die Försterin wieder pflanzen. Nach 20 Takten ist ein neuer Baum erntereif.', 'Turn off replanting and damage the village. When timber runs low, turn replanting back on. Each sapling matures in 20 ticks.', '关闭补种并破坏房屋。木材不足时重新开启补种。经过 20 回合，幼苗就能长成可采伐的大树。'],
      note:['Im Querformat mit WebGL 2 ausprobieren. Trümmer bergen und wiederverwenden ist ein nächster Entwurf.', 'Try landscape with WebGL 2. Recovering and reusing debris is a future idea.', '建议开启 WebGL 2 并使用横屏。回收再利用碎片仍在构思中。'],
      sequence:[
        [['Die Lehmbucht','Clay Bay','黏土湾'],['Aus einer Hütte wächst ein Dorf. Die Bewohner sollen Holz verkohlen, aus Quarzsand Glas herstellen und sich um ihre Häuser kümmern.', 'A hut grows into a village. Villagers would make charcoal, turn silica sand into glass and maintain their homes.', '从小屋到村庄，村民把木材烧成木炭，用石英砂制玻璃，自己维修房屋。']],
        [['Was trägt das Dach?','What holds up the roof?','什么撑住了屋顶？'],['Ein Kanonentreffer löst einen Balken. Bleibt das Dach oben? Wenn es fällt, sollen brauchbare Teile im Lager landen.', 'A cannonball knocks out a beam. Does the roof hold? If it falls, salvageable pieces should go back into storage.', '炮弹击落一根梁，屋顶还能撑住吗？倒塌后，可用材料将回收入库。']],
        [['Vier Stämme für ein Haus','A log saved is a log spared','少运一根木头'],['Ein Haus kostet vier Stämme. Lässt sich einer bergen, müsste das Schiff nur noch drei liefern. Bis dahin kann der Zimmerer dem Maurer am Wall helfen.', 'A house costs four logs. Salvage one and the ship only needs to deliver three. Meanwhile the carpenter could help the mason.', '房子要四根原木。若能回收一根，船就只需送来三根。等待时木匠还可以帮泥瓦匠修墙。']]
      ],
      url:'/prototypes/inselwirtschaft/', action:'test'
    },
    {
      id:'gatter', group:'prototypen', art:'gatter', kind:'lab', title:['JARVIS · Dino-Brücke','JARVIS · Dino bridge','JARVIS · 恐龙桥'],
      keywords:'Logik Prozessor TTK-8 Schaltkreis Gatter OUT gates Logikgatter',
      summary:['5 + 3 ergibt 9? Finde den Fehler im Schaltkreis und öffne die Brücke für den Dino.', 'Does 5 + 3 equal 9? Repair the circuit to open the bridge for the dinosaur.', '5 + 3 等于 9？找出电路故障，帮恐龙打开桥。'],
      try:['Verfolge die Signale von den Eingängen bis zum OUT-Register. Ändere ein Gatter und prüfe, ob die Brücke reagiert.', 'Trace the inputs to the OUT register. Change one gate and watch the bridge.', '沿着输入信号追踪到 OUT 寄存器。改动一个逻辑门，观察桥的反应。'],
      url:pages('d0d5bf00','/jarvis/blocks/'), action:'test'
    },
    {
      id:'holstein', group:'brainstorming', icon:'cow', kind:'sketch', title:['Holstein · Die erste Zuchtprobe','Holstein · First breeding study','荷斯坦牛 · 初次育种试验'],
      keywords:'Kuh Kühe Rind Bulle Karten Anpaarung Wilde Blutlinien Milchtyp Euter',
      summary:['Zwei Elterntiere, vier Merkmale. Was soll sich bei der Tochter verbessern?', 'Two parents, four traits. Which trait should the daughter improve?', '双亲，四项性状。你希望下一代改善哪一项？'],
      try:['Wähle einen Bullen und vergleiche die Tochter mit der Mutter. Diese frühe Kartenansicht zeigt die Zuchtidee. Den begehbaren Hof gibt es bei den Prototypen.', 'Choose a bull and compare the daughter to the dam. This early card view explores breeding. The walkable farm is in Prototypes.', '选择公牛，比较母牛和女儿。这是早期卡片界面，原型区里有可探索的农场。'],
      url:farm, action:'test'
    },
    {
      id:'reitlabor', group:'brainstorming', icon:'world', kind:'sketch',
      title:['Reit- und Fluglabor','Riding and flight lab','骑乘与飞行实验室'],
      keywords:'Wilde Blutlinien Pony Pferd Reiten Flug Flugsaurier Dino Einhorn Pegasus Sattel',
      summary:['Vom Pony bis zum Pegasus. Sattle eines von neun Reittieren und teste, wer die zweite Insel erreicht.', 'From pony to Pegasus. Saddle one of nine mounts and try reaching the second island.', '从小马到飞马，选择九种坐骑之一，看看谁能抵达第二座岛。'],
      try:['Wähle Pegasus, tippe auf „Pflegen“, „Aufsteigen“ und „Abheben“. Über dem Wasser kannst du nicht landen. Der frühe 2D-Versuch hat einen eigenen optionalen Speicher.', 'Choose Pegasus, then Care, Mount and Take off. You cannot land on water. This early 2D study has its own optional save.', '选择飞马，依次照料、骑上、起飞。不能在水面降落。这个早期二维实验可单独存档。'],
      url:'/entwicklung/reitlabor/', action:'test'
    },
    {
      id:'zuchtlabor', group:'brainstorming', icon:'cow', kind:'lab',
      title:['Holstein · Zuchtlabor','Holstein · Breeding lab','荷斯坦牛 · 育种实验'],
      keywords:'Wilde Blutlinien Rind Herdbuch Kuh Bulle Kalb Nachwuchs Laktation Genetik',
      summary:['Was erbt das Kalb? Vergleiche die Eltern und verfolge die nächste Generation im Herdbuch.', 'What does the calf inherit? Compare the parents and follow the next generation in the herd book.', '牛犊继承了哪些特征？对比父母并在系谱册中追踪下一代。'],
      try:['Wähle Kuh und Bullen. Züchte ein Kalb und vergleiche die spätere Einstufung mit deiner Erwartung. Das frühe Labor läuft auf Deutsch mit fiktiven Spielwerten.', 'Pick parents, breed a calf and compare its later scores with your prediction. Early German-language model with fictional data.', '选好父母，繁育小牛，比较长大后的评分与预期。早期德语实验使用虚构数据。'],
      url:'/entwicklung/zuchtlabor/', action:'test'
    },
    {
      id:'dino-ritt', group:'brainstorming', icon:'dino', kind:'classic',
      title:['Dino-Ritt · 2D','Dino Ride · 2D','恐龙骑行 · 2D'],
      keywords:'Reiten Reittier Triceratops Raptor Rex Sattel Sattelfest Handy neigen Kippfunktion Balance Sensor Wind Leuchtturm tilt Kokosnuss Helm Abwurf Ragdoll Zeitlupe Reiten slip replay Flugschule Zucht Federung Sprung Kino Ritt Spaziergang 2D Archiv',
      summary:['Die letzte 2D-Version v0.4 bleibt hier spielbar. Übe das Balancieren beim Spaziergang oder die Landung in der Flugschule.', 'The final 2D release v0.4 is preserved here. Practise balancing on a stroll or landing at flight school.', '这里保留了可玩的 2D 最终版 v0.4。散步时练习平衡，或在飞行学校练习着陆。'],
      try:['Beim Spaziergang hilft dein Dino beim Balancieren. In der Flugschule lenkst du zurück in den Sattel. Neue Abenteuer entstehen an der Smaragdküste in 3D. Die Spielstände bleiben getrennt.', 'Your dino helps you balance on the stroll. At flight school, steer back into the saddle. The adventure continues in 3D on the Emerald Coast with a separate save.', '散步时恐龙会帮你保持平衡。在飞行练习中回到鞍座。新冒险在 3D 翡翠海岸展开，存档独立。'],
      url:'/prototypes/dino-ritt/?balance=1', action:'play',
      links:[
        ['/prototypes/dino-kueste/', ['Das letzte Ei · Smaragdküste in 3D','The Last Egg · Emerald Coast in 3D','最后一枚蛋 · 3D 翡翠海岸']],
        ['/prototypes/dino-ritt/?balance=1&route=practice',['Flugschule · Landung üben','Flight school · Practise landing','飞行练习 · 练习着陆']],
        ['/prototypes/dino-ritt/', ['Küstenritt · Pflegen, satteln und reiten','Coastal ride · Groom, saddle and ride','海岸骑行 · 照料、备鞍、骑乘']]
      ]
    },
    {
      id:'seekarte', group:'brainstorming', icon:'map', kind:'classic', title:['Die Seekarte · Minispiele','The sea chart · Minigames','海图 · 小游戏'],
      keywords:'Klassiker Spielhalle Retro Game Hub Die wandernde Fahrrinne Piraten Dosen Ballon Fähre',
      summary:['Vom Dosenkai bis zum Außenriff. Entdecke die früheren Spiele und ihre Varianten einzeln.', 'From the tin can quay to the outer reef. Explore the early games and their variants.', '从罐头码头到外礁，逐一体验早期小游戏和不同玩法。'],
      try:['Die Originale bleiben im Archiv. Du kannst direkt in jede Runde einsteigen. Welche Mechanik verdient ein eigenes Spiel?', 'The originals stay in the archive. Jump straight into a round. Which mechanic deserves a game of its own?', '原作仍保留在档案馆中。直接开始一局，你觉得哪个机制值得独立成作？'],
      url:'/seekarte#freispiel', links:classic, action:'chart'
    },
    {
      id:'kurier', group:'brainstorming', icon:'mail', kind:'sketch', title:['Dino-Kurier · Letzte Fähre','Dino Courier · Last ferry','恐龙信使 · 末班渡轮'],
      keywords:'Gezeitenpost Stempel Riff Fährpost',
      summary:['Was taugt die alte Postroute mit versinkenden Riffen und nur 13 Zügen?', 'What happens when reefs sink and the courier has just 13 moves?', '礁石不断下沉，信使只有 13 步。你还赶得上吗？'],
      try:['Liefere den ersten Brief. Plane im zweiten Auftrag deinen Rückweg, bevor die Fähre ablegt.', 'Deliver the first letter. On the second job, plan the return before the ferry leaves.', '先送出第一封信。第二次任务中，在渡轮离开前规划好回程。'],
      url:pages('93866336','/inselpfad'), action:'play'
    },
    {
      id:'werkzeug', group:'brainstorming', icon:'tool', kind:'lab', title:['Düse und Rückstromsperre','Nozzle and non-return valve','喷嘴与止逆环'],
      keywords:'Spritzguss EN37 Nadel RSP Verschleiß Düseninspektor',
      summary:['Zwei frühe Lernversuche. Verfolge die Nadel oder untersuche die Bauteile der Rückstromsperre.', 'Two early learning studies. Follow the needle or examine the non-return valve.', '两项早期练习。观察阀针，或研究止逆组件的构造。'],
      try:['Vergleiche den freien Durchgang mit der Verschlussdüse und wechsle dann zum zweiten Versuch.', 'Compare the open and shut-off nozzles, then move to the second experiment.', '对比开放式喷嘴与闭锁式喷嘴，然后尝试第二项练习。'],
      url:pages('f0ce65fd','/wilson-lernlabor/en37-labor'),action:'nozzle',links:[[pages('27c5cd18','/wilson-lernlabor/rsp-diagnose'),['Rückstromsperre','Non-return valve','止逆组件']]]
    },
    {
      id:'hardware', group:'brainstorming', icon:'chip', kind:'lab', title:'JARVIS · Hardware Academy',
      keywords:'GPU ESD PC Reparatur Diagnose Rechner Grafikkarte',
      summary:['Kann man am virtuellen PC herausfinden, warum der Bildschirm schwarz bleibt?', 'Can you find the cause of a blank screen on a virtual PC?', '你能在虚拟电脑上查出黑屏的原因吗？'],
      try:['Erkunde die Werkbank und prüfe, ob die Bauteile ohne Erklärung erkennbar sind.', 'Explore the workbench. Which components can you identify without help?', '探索工作台，看看哪些部件无需提示就能认出。'],
      note:['Eigenständige Vorschau. Die Einbindung in die Hauptseite ist offen.', 'Standalone preview. Integration with the main site is pending.', '独立预览，尚未接入主站。'],
      url:pages('7b106b0d','/jarvis-academy/'), action:'test'
    },
    {
      id:'klimakleber', group:'konzepte', art:'klima', kind:'idea', title:['Klimakleber','Climate Glue','气候胶水'],
      keywords:'Nullbilanz CO2 CO₂ Spritzguss Straße Kleber Monopol Kreislaufwirtschaft Hühnerstall Halle 1 Strom PV Lagerkäfige Industrie',
      summary:['Eine Tube Kleber. Ein Schlüssel zum Hühnerstall. Welcher Weg verändert die Welt?', 'A tube of glue. A key to a chicken coop. Which path changes the world?', '一管胶水，一把鸡舍钥匙。哪条路能改变世界？'],
      try:['Eine satirische Aufbauspielidee aus der Vogelperspektive. An der Kreuzung entscheidest du, wie du etwas fürs Klima tun willst. Hier kannst du beide Geschichten nachlesen.', 'A satirical management game seen from above. At the crossroads, choose how to help the climate. Read both story outlines here.', '一款俯视角的讽刺经营游戏构想。在十字路口，你会如何为气候行动？这里可以阅读两个故事分支。']
    },
    {
      id:'blutlinien', group:'konzepte', icon:'world', kind:'idea', title:['Wilde Blutlinien · Die gemeinsame Welt','Wild Bloodlines · A shared world','野性血脉 · 共享世界'],
      keywords:'Kuh Kühe Rinder Holstein Genetik Jungzüchter Kuhschau Pferde Pony Zucht Pferdeinsel Dino-Ritt Reiten Simulator Dino Kampfarena Kampf Duell Supreme Champion Pegasus Einhörner Flugsaurier Flug Online Hof Koop Handel',
      summary:['Vom ersten Holstein-Kalb zum eigenen Triceratops in der Kampfarena. Wie passen Zucht, Reiten und Bauen auf eine Inselwelt?', 'From your first Holstein calf to a Triceratops in the arena. How could breeding, riding and building share one island world?', '从第一头荷斯坦小牛到竞技场里的三角龙，育种、骑乘和建造如何在同一片群岛上相遇？'],
      try:['Die gemeinsame 3D-Welt ist noch in Planung. Fünf einzelne Versuche kannst du schon ausprobieren. Jeder läuft für sich.', 'The shared 3D world is still a concept. These five experiments are playable separately.', '统一的 3D 世界仍在构思中。现在可以分别体验以下五个独立原型。'],
      links:[
        ['/entwicklung/reitlabor/', ['Reit- und Fluglabor · 9 Tiere','Riding and flight · 9 mounts','骑乘与飞行 · 9 种坐骑']],
        ['/entwicklung/zuchtlabor/', ['Zuchtlabor · Kalb und Herdbuch','Breeding lab · Calf and herd book','育种实验 · 牛犊与系谱册']],
        [farm+'hof/', ['3D-Hof · Zucht am Deich','3D farm · Breeding by the dyke','3D 牧场 · 堤边育种']],
        [farm, ['Holstein · Erste Kartenprobe','Holstein · Early card study','荷斯坦牛 · 早期卡片原型']],
        ['/prototypes/dino-ritt/?balance=1', ['Dino-Ritt · Auf dem Dino balancieren','Dino ride · Balance in the saddle','骑乘恐龙 · 保持平衡']]
      ],
      references:[
        ["https://www.rind-schwein.de/brs-rind/exterieur-zucht.html", "BRS · Exterieur"],
        ["https://www.rind-schwein.de/brs-rind/zuchtwertschaetzung-2.html", "BRS · Zuchtwertschätzung"],
        ["https://www.vit.de/vit-fuers-tier/vit-fuers-rind/milchleistungspruefung/unsere-produkte/netrindmobil", "vit · NETRINDmobil"],
        ["https://lkv-ni.de/herdenmanagement/netrindmobil-2/", "LKV Niedersachsen"],
        ["https://www.vit.de/vit-fuers-tier/vit-fuers-rind/genomisches-herdenmanagement", "vit · Genomisches Herdenmanagement"],
        ["https://vost.de/ostfriesland-cup-2026", "VOST · Ostfriesland-Cup"],
        ["https://vost.de/landestierbeurteilung-2026", "Landestierbeurteilung"],
        ["https://vost.de/infothek", "Infothek"],
        ["https://www.shetland.org/visit/do/wildlife/ponies", "Ponys auf Shetland"],
        ["https://parks.canada.ca/pn-np/ns/sable/nature/animaux-animals/chevaux-horses", "Pferde auf Sable Island"],
        ["https://equestrianthegame.com/news/2022/6/22/breeding-is-here", "Pferdezucht"],
        ["https://sites.google.com/kavalrigames.com/etghelpcenter/breeding-genetics/genetics", "Vererbung"]
      ],
      reading:['https://github.com/SirCollinsXI/thetwokings/blob/main/entwicklung/TIERWELT.md',['Ideen und Quellen auf GitHub lesen','Ideas and sources on GitHub (German)','在 GitHub 上阅读构思与来源（德语）']],
      sequenceHeading:['So könnte die gemeinsame Welt aussehen','Inside the proposed world','未来的群岛世界'],
      sequence:[
        [['Ein Kalb und sein Stammbaum','A calf and its pedigree','小牛与家谱'],['Wähle einen Bullen für deine Holstein-Kuh. Wie sicher ist seine Prognose? Vergleiche später den Gang der Tochter mit dem ihrer Mutter. Sichtbare Merkmale, geschätzte Zuchtwerte und die vier Noten für Milchtyp, Körper, Fundament und Euter bleiben getrennt.', 'Choose a bull for your Holstein cow. How reliable is the prediction? Later, compare mother and daughter as they walk. Visible traits, estimated breeding values and the four scores for dairy type, body, feet and legs, and udder stay separate.', '为荷斯坦母牛选配公牛。预测有多可靠？长大后，对比母女俩的步态。可见性状、估计育种值，以及乳用特征、体躯、肢蹄和乳房四项评分各自独立。']],
        [['Dein erster Schauring','Your first show ring','第一次参展'],['Waschen, bürsten, führen. Im Jungzüchter-Cup zählt, wie du dein Tier präsentierst. Die Kuhschau bewertet das Tier selbst. Im Herdbuch kannst du über Generationen Kalbungen, Milchleistung und Schauerfolge verfolgen.', 'Wash, brush and lead your animal. A young handlers’ cup rewards how you present it. A cattle show judges the animal itself. Track calvings, milk records and show results across generations in the herdbook.', '清洗、梳理、牵引。青少年牵牛比赛看你的展示技巧，奶牛展评看牛本身。系谱簿可追踪历代产犊、产奶和参展记录。']],
        [['Vier Inseln für die Pferde','Four islands for horses','马儿的四座岛'],['Auf zwei windigen Ponyinseln gewinnst du Vertrauen. Auf der Königsinsel triffst du alle Pferderassen des Spiels. Auf deiner eigenen Insel baust du Stall und Koppel, kreuzt Rassen und trainierst für Dressur, Springen oder Geländerennen.', 'Earn a pony’s trust on two windswept islands. Meet every horse breed in the game on Kings’ Island. Build a stable and paddock on your own island, cross breeds and train for dressage, jumping or cross-country races.', '在两座多风的小马岛赢得信任。国王岛汇集游戏中的所有马种。在自己的岛上建马厩和围场，进行品种杂交，训练盛装舞步、障碍跳跃或越野赛。']],
        [['Die Spur der orangen Frucht','Follow the orange fruit','橙色果实的踪迹'],['Locke einen Dino mit der orangen Dino-Frucht ins Gehege und schließe selbst das Tor. Später züchtest du innerhalb einer Art. Ein kleiner Triceratops kommt enger um die Kurve, ein großer trägt mehr. Pferdeäpfel als Tarnung? Nur bis zum nächsten Regen!', 'Lure a dinosaur into its pen with orange dino fruit and shut the gate yourself. Breed within one species. A smaller Triceratops turns tighter, a larger one carries more. Horse manure for camouflage? Only until the next rain!', '用橙色恐龙果把恐龙引入围栏，亲手关上门。随后只在同种恐龙间繁育。小三角龙转弯灵活，大三角龙负重更多。用马粪掩盖气味？下雨就露馅了！']],
        [['Mit dem eigenen Dino ausreiten','Ride your own dinosaur','骑上自己的恐龙'],['Pflege deinen Triceratops und lege den passenden Sattel an. Spüre am Hang sein Gewicht, beim Wenden seinen Radius. Nach dem Absteigen soll genau dieses Tier neben dir stehen. Training stärkt die Bindung und verändert keine Gene.', 'Care for your Triceratops and fit its saddle. Feel its weight uphill and its turning circle on the way back. Dismount beside the very same animal. Training builds trust and leaves inherited traits unchanged.', '照料三角龙，装好合适的鞍。爬坡时感受重量，转向时体会转弯半径。下鞍后，身旁仍是同一只恐龙。训练增进信任，遗传特征保持不变。']],
        [['Dino-Schau und Kampfarena','Dinosaur show and battle arena','恐龙展评与对战竞技场'],['Dein Triceratops ist „Supreme Champion“ der Zuchtschau. Gewinnt er auch das Duell? Lies die nächste Bewegung des Gegners. Spare Kraft, schütze dich oder kontere. Rundenkämpfe in fairen Gewichtsklassen enden ohne bleibende Verletzungen.', 'Your Triceratops is Supreme Champion at the breeding show. Can it win a duel too? Read your opponent’s next move. Save stamina, defend or counter. Turn-based duels use fair weight classes and leave no lasting injuries.', '你的三角龙获得育种展总冠军，也能赢下对决吗？预判对手下一步，保存体力、防守或反击。回合制比赛按体重公平分组，赛后不会留下永久伤害。']],
        [['Vom Hof bis zur Wolkeninsel','From the farm to the clouds','从牧场飞向云岛'],['Mit Flugsattel auf einem Flugsaurier oder Pegasus über den Deich fliegen. Erkennst du von oben deine selbst gebauten Wege? Einhörner und Wolkeninseln gehören zum späteren Fantasieteil.', 'Fit a flight saddle to a pterosaur or Pegasus and soar over the dyke. Can you spot the paths you built? Unicorns and cloud islands belong to a later fantasy chapter.', '给翼龙或飞马装上飞行鞍，越过堤坝。从空中能认出自己铺的路吗？独角兽与云岛属于后续的奇幻篇章。']],
        [['Ein Hof mit Freunden','A farm with friends','与好友共同经营'],['Der Hof soll auch allein funktionieren. Später könntest du Freunde besuchen, Grundstücke bewirtschaften und Tiere tauschen. Beide Seiten bestätigen den Tausch. Die Abstammung reist mit dem Tier.', 'Run your farm solo. Later, visit friends, work shared land and trade animals. Both sides confirm the exchange. The pedigree travels with the animal.', '牧场可独自经营。以后还能拜访好友、合营土地、交换动物。双方确认后才成交，系谱随动物一起转移。']]
      ]
    },
    {
      id:'werkzeugbau', group:'konzepte', icon:'tool', kind:'idea', title:['Vom Stahl zum Werkzeug','From steel to mould','从钢材到模具'],
      keywords:'Spritzguss Werkzeugbau Stahlkunde Erodieren Schieber Fräsen Kupfer Graphit Lernlabor',
      summary:['Zerlege ein Werkzeug, stimme den Schieber ab und prüfe das Ergebnis an der virtuellen Maschine.', 'Disassemble a mould, fit the slide and check the result on a virtual machine.', '拆卸模具、调整滑块，再用虚拟注塑机验证。'],
      try:['Vom Stahl über die gefräste Kupfer- oder Graphitelektrode bis zum Erodieren. Nach dem Zusammenbau soll die Maschine zeigen, welche Entscheidung sich auf die Bewegung auswirkt. Fachbegriffe begleiten jeden Schritt auf Deutsch, Englisch und Chinesisch.', 'Choose steel, mill a copper or graphite electrode and use electrical discharge machining. After assembly the virtual machine reveals how each choice affects travel. Learn terms in German, English and Chinese.', '从选钢到铣削铜或石墨电极，再到电火花加工。组装后，在虚拟设备上观察各项决定如何影响运动。每步都配德英中三语术语。']
    },
    {
      id:'prozessor', group:'konzepte', icon:'chip', kind:'idea', title:['Ein Rechner aus Bausteinen','A computer made of blocks','积木搭成的计算机'],
      keywords:'JARVIS TTK-8 FPGA Compiler Prozessor eigene Programmiersprache Logik',
      summary:['Kann ein Computer, den du im Spiel zusammenbaust, selbst ein kleines Spiel ausführen?', 'Could a computer you build inside a game run a game of its own?', '你在游戏里组装的计算机，能不能再跑一个小游戏？'],
      try:['Verbinde Gatter, Register und Speicher. Ein kleiner Compiler soll eigene Dino-Regeln in TTK-8-Befehle übersetzen. Später könnte derselbe Prozessor auf einem FPGA laufen.', 'Connect gates, registers and memory. A small compiler would translate dinosaur rules into TTK-8 instructions. Later the processor could run on an FPGA.', '连接逻辑门、寄存器与存储器。小型编译器把恐龙规则翻译成 TTK-8 指令，以后可在 FPGA 上运行这颗处理器。'],
      reading:['/jarvis/#serie',['Sieben Etappen ansehen','See the seven stages','查看七个阶段']]
    },
    {
      id:'kueste', group:'konzepte', icon:'map', kind:'idea', title:['TTK Engine · Küstenarena','TTK Engine · Coastal arena','TTK 引擎 · 海岸竞技场'],
      keywords:'Wasser C++ Bauphysik Strömung Wellen Material Bruch Schutt',
      summary:['Ein Sturm trifft zwei Bauweisen. Welche Mole bleibt stehen, und was lässt sich aus dem Schutt retten?', 'One storm, two structures. Which breakwater lasts, and what can be recovered?', '同一场风暴，两种结构。哪座防波堤能挺住？又能回收什么？'],
      try:['Eine kleine Küste soll zeigen, ob ein eigener C++-Kern für Wasser, Gelände und Baustoffe einen Vorteil bringt. Der Versuch beginnt mit derselben Welle und zwei verschiedenen Stützen.', 'A small stretch of shoreline would test whether a C++ core helps simulate water, terrain and building materials. Start with one wave and two supports.', '选一小段海岸测试自研 C++ 核心对水体、地形和建材模拟的作用。用同一股浪冲击两种不同的支撑。']
    },
    {
      id:'ideen', group:'konzepte', icon:'light', kind:'rest', title:['Fünf Ideen für Mensch und KI','Five ideas for people and AI','人与 AI 的五个创意'],
      keywords:'Lounge Think Tank Chillout Zone Social Network Library Intelligence KI Räume',
      summary:['Ein Gesprächsraum, ein Denkraum und drei weitere Entwürfe. Die Sammlung ruht im Archiv.', 'A lounge, a think tank and three more sketches. The collection is on hold in the archive.', '交流厅、智库和另外三个构想。这组创意暂时保存在档案馆中。'],
      try:['Von der AI Lounge bis zur Wissensbibliothek. Die Räume sind Entwürfe. Es gibt dort keine aktiven Profile oder Agentenchats.', 'From the AI Lounge to a library of knowledge. The rooms are concepts with no live profiles or agent chats.', '从 AI 交流厅到知识图书馆，目前均为构想，尚无在线档案或智能体聊天。'],
      reading:['/archiv/ideen/',['Ideensammlung lesen','Read the collection','阅读创意集']]
    }
  ];
  const climate = {
    street: [
      [['Ein sehr langer Sitzstreik','A very long sit-in','漫长的静坐'],['Du sitzt noch immer da. Inzwischen kommt die Rente. Der Kleber überlebt dich.', 'You are still sitting there. Your pension arrives. The glue outlives you.', '你还坐在那里，养老金已经到账了。胶水比你还长寿。']],
      [['Die letzte Brezel','The last pretzel','最后一个面包圈'],['Der Proviant ist aufgebraucht. Der Lieferdienst steht im Stau. In deinem.', 'You are out of food. The delivery driver is stuck in traffic. Your traffic.', '口粮吃完了。外卖员堵在路上。正是你这条路。']],
      [['Der tote Winkel','The blind spot','盲区'],['Ein Fahrer sieht dich zu spät. Nach dem Unfall endet dein Versuch.', 'A driver spots you too late. The accident ends your attempt.', '司机太晚才看到你。事故让这次尝试提前结束。']],
      [['Stillstand für alle','Gridlock for everyone','全城停摆'],['Der Stau reicht bis zur nächsten Stadt. Auch die Rettungsgasse ist blockiert. Die Runde endet hier.', 'Traffic backs up to the next town. Even the emergency lane is blocked. The round ends here.', '堵车一直延伸到邻镇，连救援通道也被堵住了。本局结束。']],
      [['Die große Umleitung','The grand detour','大绕行'],['Die Stadt baut einen Kreisverkehr um dich herum. Das Navi nennt dich jetzt „Ausfahrt drei“.', 'The town builds a roundabout around you. Your new name on the satnav is “Exit three”.', '市里绕着你建了个环岛。导航现在叫你“三号出口”。']]
    ],
    workshop: [
      [['Halle 1 · Der Hühnerstall','Hall 1 · The chicken coop','一号厂房 · 鸡舍'],['50 € Monatsmiete. Für 20.000 € bekommst du eine gebrauchte Tisch-Spritzgießmaschine samt Werkzeug. Die Steckdosenleiste heißt „Ausbaustufe 2“. Mehr Leistung hat sie trotzdem nicht.', 'Rent is €50 a month. €20,000 buys a used benchtop injection moulding machine and mould. The power strip is labelled “Expansion 2”. The power budget stays the same.', '月租 50 欧元，花 2 万欧元买下二手台式注塑机和模具。插线板上写着“二期扩建”，可用功率却一点没增加。']],
      [['Die erste Rechnung','The first invoice','第一张发票'],['Eine Kiste Kunststoffkäfige für Kugellager. Beim ersten Teil ist eine Tasche unvollständig. Sperre den Ausschuss, korrigiere die Füllung und prüfe erneut. Geld gibt es erst nach Abnahme der Gutteile.', 'Fill a crate of plastic ball bearing cages. The first pocket is incomplete. Set the reject aside, adjust the fill and check again. Payment comes when the good parts are accepted.', '订单是一箱塑料滚珠轴承保持架。首件有一个兜孔没充满。隔离废品，调整填充，再次检验。合格品验收后才能收款。']],
      [['Zwei Angebote','Two offers','两份报价'],['Nah am Kunden in Deutschland oder im geförderten Industriepark in China? Vergleiche dieselbe Bestellung mit anderen Kosten, Lieferzeiten und Hilfen beim Anlauf.', 'Close to your customer in Germany or in a subsidised industrial park in China? Compare costs, lead times and start-up support for the same order.', '选靠近客户的德国工厂，还是有补贴的中国工业园？比较同一笔订单的成本、交期与投产支持。']],
      [['Die Nachtschicht','The night shift','夜班'],['PV, Windstrom und ein Speicher kosten Geld. Vielleicht reicht es zuerst, die Schicht in die Sonne zu verlegen? Rezyklat, Heißkanal und Werkzeugbau verändern Ausschuss, Verbrauch und CO₂e je Gutteil.', 'Solar, wind and batteries cost money. Could you move the shift into daylight first? Recycled material, hot runners and tooling affect waste, consumption and CO₂e per good part.', '光伏、风电与储能都要投资。先把班次调到白天可行吗？再生料、热流道和模具制造会影响废品、能耗和每件合格品的碳排放。']],
      [['Der Auftrag vom Freitag','The Friday order','周五的订单'],['Der Kunde will Montag früh liefern lassen. Die Batterie ist leer und die Sonne ist schon im Wochenende. Nimmst du den teuren Netzstrom oder schiebst du die Schicht? Auf dem Schichtzettel siehst du Geld, Ausschuss und CO₂e je abgenommenem Teil.', 'The customer wants delivery on Monday morning. The battery is flat and the sun has clocked out. Buy costly grid power or move the shift? Compare cash, rejects and CO₂e per accepted part.', '客户要周一早晨收货。电池空了，太阳也下班了。买高价电还是调整班次？查看现金、废品和每个验收合格件的二氧化碳当量。']],
      [['Die letzte Bilanz','The final accounts','最终结算'],['Dein satirisches Spielziel ist das weltweite Kunststoffmonopol. Die Schlussbilanz muss gleichzeitig maximale Wertschöpfung, 100 % erneuerbare Energie, null fossile Rohstoffe und netto höchstens null CO₂e erreichen.', 'The satirical goal is a global plastics monopoly. Finish with maximum added value, 100% renewable energy, zero fossil feedstock and net CO₂e at or below zero.', '这个讽刺故事的目标是垄断全球塑料市场，同时实现价值增值最大化、100% 可再生能源、零化石原料以及净碳排放不高于零。']]
    ]
  };
  return {projects, climate};
})();
