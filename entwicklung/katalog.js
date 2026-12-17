// A fixed catalogue of public experiments. DE, EN and 中文 share the same routes.
// A concept may link to reading material, but never gets a launch action.
window.ttkDevelopment = (() => {
  'use strict';
  const pages = (build, path) => 'https://' + build + '.wuesten-bogen-app.pages.dev' + path;
  const island = pages('prototype-inselwacht-vulkani', '/prototypes/inselwacht/');
  const farm = pages('ddaf9560', '/wilde-blutlinien/');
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
      url:pages('0fb0a778','/prototypes/inselwacht-3d/'), action:'play'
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
      links:[[pages('prototype-inselwacht-vulkani','/prototypes/inselwacht/?pfad=bruecke'),['Freie Fahrt · Treppe und Brücke','Open road · Stairs and bridge','畅通无阻 · 楼梯与桥']]]
    },
    {
      id:'gezeitenbruch', group:'prototypen', art:'hafen', kind:'game', title:['Gezeitenbruch','Gezeitenbruch','潮汐港'],
      keywords:'Hafen Pixel Jump Run Leuchtturm Fähre Ebbe Flut Gezeiten Kiste Bestlauf Schatten',
      summary:['Ein Paket, zwei Wege zum Leuchtturm. Nimm bei Ebbe die Pfähle oder erwische bei Flut die Fähre.', 'One parcel, two routes. Hop across the posts at low tide or catch the ferry at high tide.', '同一个包裹，两条通往灯塔的路。退潮跳木桩，涨潮赶渡轮。'],
      try:['Laufen und Springen gehen gleichzeitig. Bei Flut hilft dir die Kiste aufs Schiff. Nach der ersten Lieferung kannst du gegen deinen eigenen Schatten antreten.', 'Run and jump at the same time. Use the crate to board at high tide. After delivering, race your own ghost.', '可以边跑边跳。涨潮时踩箱子登船。送达后可挑战自己的影子。'],
      note:['Der Bestlauf gilt für den gewählten Weg und bleibt bis zum Neuladen erhalten.', 'The ghost belongs to this route and lasts until the page reloads.', '每条路线单独保存最佳记录，刷新页面后清除。'],
      url:pages('328760d6','/prototypes/gezeitenbruch-mobile/Gezeitenbruch'), action:'play'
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
      keywords:'Holzfäller Holz Dorf Bewohner Kreislaufwirtschaft Dino Insel Wiederaufbau Schiff Maurer Zimmerer Mauer',
      summary:['Halte ein volles Holzschiff an, beschädige ein Haus und beobachte, wer im Dorf noch arbeiten kann.', 'Stop a ship full of timber, damage a house and see who can still work in the village.', '让满载木材的船停下，损坏一所房子，看看村里谁还能继续干活。'],
      try:['Vier Stämme braucht ein Haus. Stoppe das Schiff, wenn es voll ist. Starte die Lieferung wieder und folge dem Holz bis ins Lager. Wer seine eigene Arbeit beendet, hilft beim Nachbarn.', 'One house needs four logs. Pause a loaded ship, resume and follow the timber to storage. Workers help one another once their own job is done.', '一座房子需要四根原木。满船时暂停，再恢复航运，观察原木入库。工人完成本职工作后会相互帮忙。'],
      note:['Im Querformat mit WebGL 2 ausprobieren. Trümmer bergen und wiederverwenden ist ein nächster Entwurf.', 'Try landscape with WebGL 2. Recovering and reusing debris is a future idea.', '建议开启 WebGL 2 并使用横屏。回收再利用碎片仍在构思中。'],
      sequence:[
        [['Die Lehmbucht','Clay Bay','黏土湾'],['Aus einer Hütte wächst ein Dorf. Die Bewohner sollen Holz verkohlen, aus Quarzsand Glas herstellen und sich um ihre Häuser kümmern.', 'A hut grows into a village. Villagers would make charcoal, turn silica sand into glass and maintain their homes.', '从小屋到村庄，村民把木材烧成木炭，用石英砂制玻璃，自己维修房屋。']],
        [['Was trägt das Dach?','What holds up the roof?','什么撑住了屋顶？'],['Ein Kanonentreffer löst einen Balken. Bleibt das Dach oben? Wenn es fällt, sollen brauchbare Teile im Lager landen.', 'A cannonball knocks out a beam. Does the roof hold? If it falls, salvageable pieces should go back into storage.', '炮弹击落一根梁，屋顶还能撑住吗？倒塌后，可用材料将回收入库。']],
        [['Vier Stämme für ein Haus','A log saved is a log spared','少运一根木头'],['Ein Haus kostet vier Stämme. Lässt sich einer bergen, müsste das Schiff nur noch drei liefern. Bis dahin kann der Zimmerer dem Maurer am Wall helfen.', 'A house costs four logs. Salvage one and the ship only needs to deliver three. Meanwhile the carpenter could help the mason.', '房子要四根原木。若能回收一根，船就只需送来三根。等待时木匠还可以帮泥瓦匠修墙。']]
      ],
      url:pages('174f3385','/prototypes/inselwirtschaft/'), action:'test'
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
      id:'dino-ritt', group:'brainstorming', icon:'dino', kind:'sketch', title:['Dino-Ritt','Dino ride','骑乘恐龙'],
      keywords:'Reiten Reittier Triceratops Raptor Rex Sattel',
      summary:['Pflegen, satteln, aufsteigen. Wie unterschiedlich sollten sich drei Dinos beim Reiten anfühlen?', 'Groom, saddle, ride. How different should three dinosaur mounts feel?', '照料、备鞍、骑乘。三种恐龙骑起来应该有什么不同？'],
      try:['Reite zur Flagge und wieder zum Stall. Steige ab und versuche dieselbe Strecke mit einem anderen Tier.', 'Ride to the flag, return and dismount. Try the same route with a different animal.', '骑到旗帜再返回兽栏。下坐骑后换另一只走同一条路线。'],
      url:pages('f04505a9','/prototypes/dino-ritt/'), action:'test'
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
      id:'wehrgang', group:'konzepte', icon:'map', kind:'idea', title:['Inselwacht · Über und unter der Mauer','Island Watch · Over and under','岛屿守卫 · 墙上墙下'],
      keywords:'Wehrgang Brücke Stütze Wanderer A nach B Durchlass Freie Fahrt Postauto Beschuss',
      summary:['Der Wanderer braucht oben einen Weg. Das Postauto muss unten durch. Wo darf ein Pfeiler stehen?', 'A hiker needs a walkway above and the van needs a road below. Where can you put a pillar?', '行人要从墙上走，邮车要从墙下过。柱子该立在哪里？'],
      try:['Erst laufen beide Wege ohne Beschuss. In der zweiten Runde trifft eine Kugel die tragende Stütze. Jetzt kann der obere Weg halten, während Trümmer die Straße versperren. Gewonnen wäre erst, wenn beide die andere Seite erreichen.', 'First try both routes without cannon fire. In round two a shot hits a load-bearing pillar. The walkway might hold while rubble blocks the road. Both travellers must reach the far side.', '先在没有炮击时走通两条路，第二轮再击中承重柱。上层通道可能完好，碎块却堵住了下方道路。两者都到达对岸才算获胜。'],
      note:['Idee für ein gemeinsames 3D-Level. Die vier Aufgaben in „Freie Fahrt“ testen Wanderer und Postauto einzeln.', 'A combined 3D level idea. The four Open Road stages test the hiker and the van separately.', '这是组合式 3D 关卡的构想。“畅通无阻”的四个关卡分别考验行人和邮车。']
    },
    {
      id:'blutlinien', group:'konzepte', icon:'world', kind:'idea', title:['Wilde Blutlinien · Die gemeinsame Welt','Wild Bloodlines · A shared world','野性血脉 · 共享世界'],
      keywords:'Pferde Einhörner Flugsaurier Dino Zucht Online Hof Koop Handel Kampf',
      summary:['Ein Hof für dich, ein Hof mit Freunden oder ein Betrieb in einer gemeinsamen Welt?', 'Your own farm, a shared farm with friends, or a business in one connected world?', '自己的牧场、与好友共同经营的牧场，还是共享世界中的一家企业？'],
      try:['Besuche Freunde, teile die Arbeit im Stall und tausche Tiere. Stammbaum und Training sollen bei Pferderennen und rundenbasierten Dino-Duellen eine Rolle spielen. Wer hoch hinaus will, sattelt einen Flugsaurier.', 'Visit friends, share stable work and trade animals. Pedigree and training would matter in horse races and turn-based dinosaur duels. Saddle a pterosaur to see the world from above.', '拜访好友，一起照料马厩、交换动物。马赛和回合制恐龙对决都要考虑血统与训练。还可以骑上翼龙俯瞰世界。'],
      note:['Die gemeinsame Onlinewelt ist ein Ziel. Die einzelnen Zucht- und Reitproben findest du weiter oben.', 'The connected online world is an idea. Breeding and riding already have separate studies.', '在线世界尚在构思。育种与骑乘已各有独立试验。']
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
