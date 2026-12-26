// The album records one Christmas meal. Times and quantities stay fixed when the shopping list changes.
const photos = [
  {file:'weihnachten/gemuese', width:1060, height:763, time:'12:04',
    text:[
      ["Auf dem Brett","Sellerie in Stiften, Karotten in Scheiben und ein Häufchen Petersilie. So fängt die Soße an."],
      ["On the chopping board","Celeriac cut into sticks, carrots in rounds and a little pile of parsley. This is where the gravy begins."],
      ["砧板上的准备","根芹切条，胡萝卜切片，再来一小堆欧芹。肉汁就是从这里开始的。"]
    ]
  },
  {file:'weihnachten/braeter', width:1060, height:707, time:'12:16',
    text:[
      ["Das Bett für den Braten","Lauch und Karotten bedecken den Boden des Bräters. Obenauf liegen die dünnen Knoblauchscheiben."],
      ["A bed of vegetables for the beef","Leeks and carrots cover the bottom of the roasting pan. Thin slices of garlic sit on top."],
      ["给牛肉铺一层蔬菜","韭葱和胡萝卜铺满锅底，上面放着薄薄的蒜片。"]
    ]
  },
  {file:'weihnachten/merlot', width:854, height:568, time:'12:25',
    text:[
      ["Der erste Schuss Merlot","Über dem Gemüse steigt Dampf auf. Insgesamt kommt ein Liter Rotwein in den Bräter."],
      ["The first splash of Merlot","Steam rises from the vegetables. All told, we pour a litre of red wine into the pan."],
      ["先倒一点梅洛红酒","蔬菜冒着热气。这一锅前后一共加了一升红酒。"]
    ]
  },
  {file:'weihnachten/senf', width:870, height:664, time:'12:30',
    text:[
      ["Einmal rundum Senf","Die Spuren vom Verstreichen sind noch zu sehen. Weitere Gewürze kamen bei uns nicht ans Fleisch."],
      ["Mustard all over","You can still see the streaks where we spread the mustard. That was all we used to season the beef."],
      ["四面都抹上芥末酱","还能看见抹芥末酱留下的纹路。我们给牛肉调味，只用了芥末酱。"]
    ]
  },
  {file:'weihnachten/pfanne', width:1008, height:756, time:'13:03',
    text:[
      ["Zwei Stücke, eine Pfanne","Das erste Stück liegt schon im Bräter. Das zweite hat in der Pfanne eine kräftige Kruste bekommen."],
      ["Two cuts, one frying pan","The first piece is already in the roasting pan. The second has a deep brown crust from the frying pan."],
      ["两块牛肉，一口煎锅","第一块已经放进烤锅，第二块在煎锅里煎出了一层深褐色的焦壳。"]
    ]
  },
  {file:'schmoren', width:840, height:560, time:'13:05',
    text:[
      ["Beide im Bräter","Jetzt liegen beide Stücke nebeneinander im Sud. Zusammen wiegen sie vor dem Anbraten 3,92 Kilo."],
      ["Both in the roasting pan","The two pieces now sit side by side in the braising liquid. Before searing, they weighed 3.92 kg together."],
      ["两块牛肉都入锅了","两块牛肉现在并排浸在汤汁里。下锅煎之前，一共重 3.92 千克。"]
    ]
  },
  {file:'weihnachten/ofen', width:1060, height:706, time:'17:12',
    text:[
      ["Ein Blick durch den Deckel","Nachmittags ist der Sud dunkel und die Scheibe beschlagen. Das ist der Moment für einen kurzen Blick in den Ofen."],
      ["A peek through the lid","By afternoon the braising liquid has darkened and the glass has steamed up. Time for a quick peek inside the oven."],
      ["透过锅盖看一眼","到了下午，汤汁颜色深了，玻璃盖上也蒙了一层水汽。这时候正好往烤箱里瞧一眼。"]
    ]
  },
  {file:'weihnachten/teig', width:1060, height:516, time:'10:46',
    text:[
      ["Drei Reihen zu je zehn","Die Teigkugeln liegen bereit. Dahinter warten schon die gerösteten Brotwürfel."],
      ["Three rows of ten","The balls of dough are ready. Just behind them, the toasted bread cubes are waiting."],
      ["三排，每排十个","面团已经搓成球，后面就是备好的烤面包丁。"]
    ]
  },
  {file:'weihnachten/mulden', width:1060, height:454, time:'10:55',
    text:[
      ["Dreißig kleine Mulden","Dieselbe Arbeitsfläche neun Minuten später. Jetzt sieht man, was in jedem Kloß steckt."],
      ["Thirty little hollows","The same worktop nine minutes later. Now you can see what goes inside each dumpling."],
      ["三十个小窝","九分钟后，还是这张台面。现在能看清每个土豆团子里都包了什么。"]
    ]
  },
  {file:'kloesse', width:840, height:560, time:'10:55',
    text:[
      ["Ein Blick in die Mitte","Aus der Nähe sieht man den Teigrand, der sich gleich über den Brotwürfeln schließen lässt."],
      ["A look inside","Up close you can see the rim of dough, ready to fold over the toasted bread cubes."],
      ["凑近看看馅儿","凑近一看，面团边缘围着烤面包丁。再把边缘往中间一拢，就能包住馅儿了。"]
    ]
  },
  {file:'weihnachten/geformt', width:1060, height:622, time:'11:20',
    text:[
      ["Die Füllung ist verschwunden","Die Klöße sind wieder rund. Kleine Unebenheiten an der Naht lassen sich mit feuchten Händen glatt streichen."],
      ["The filling disappears","The dumplings are round again. Damp hands make it easy to smooth out any little bumps along the seam."],
      ["馅儿藏好了","土豆团子又圆起来了。收口处有些小疙瘩，手上沾点水就能抹平。"]
    ]
  },
  {file:'weihnachten/messung', width:1060, height:702, time:'11:29',
    text:[
      ["Die Messstelle","Der Fühler steckt im dicksten Teil des Bratens. Rundherum sieht man die Karottenscheiben vom Vortag."],
      ["Where the probe goes","The probe sits in the thickest part of the roast. All around it are the carrot slices from the day before."],
      ["探针插在哪里","温度计的探针插在牛肉最厚的地方，周围还能看见前一天切的胡萝卜片。"]
    ]
  },
  {file:'braten-sosse', width:840, height:560, time:'11:33',
    text:[
      ["Die Soße im kleinen Topf","Ein Teil des Suds kommt in den hohen Topf. Der Stabmixer macht das weiche Gemüse zur Bindung für die Soße."],
      ["Gravy in a small saucepan","Some of the braising liquid goes into a tall saucepan. A hand blender turns the softened vegetables into a purée that thickens the gravy."],
      ["小锅里的肉汁","舀一部分汤汁到高身小锅里，用手持搅拌棒把炖软的蔬菜打成泥，肉汁就浓稠了。"]
    ]
  },
  {file:'weihnachten/toepfe', width:1060, height:707, time:'11:55',
    text:[
      ["Zwei Töpfe voller Klöße","Vorne ziehen die Klöße, hinten stehen Rotkohl und Soße. Auf dem Brett wartet die nächste Runde."],
      ["Two pots full of dumplings","The dumplings are gently poaching at the front, with the red cabbage and gravy behind them. The next batch is waiting on the board."],
      ["满满两锅土豆团子","前面两口锅里的团子正用小火慢煮，后面是紫甘蓝和肉汁。下一批还在砧板上等着。"]
    ]
  },
  {file:'weihnachten/brett', width:1060, height:665, time:'12:12',
    text:[
      ["Kurz vor dem Anschneiden","Der Braten liegt auf dem Holzbrett. An der Kruste hängen noch ein paar Scheiben vom Gemüse."],
      ["Just before carving","The roast is on the wooden board. A few thin slices of veg still cling to the crust."],
      ["正要切片","牛肉放上了木砧板，焦香的外皮上还粘着几片蔬菜。"]
    ]
  },
  {file:'rinderbraten', width:1080, height:720, time:'12:24',
    text:[
      ["Die Soßenkanne kommt mit","Der Braten steht auf dem Tisch. Und für den letzten Kloß ist auch noch Soße da. Frohe Weihnachten!"],
      ["Bring the gravy jug too","The roast is on the table. And there’s still enough gravy for the very last dumpling. Merry Christmas!"],
      ["肉汁壶也上桌了","牛肉端上桌了。就连最后一个土豆团子，也还有足够的肉汁可蘸。圣诞快乐！"]
    ]
  }
];

const full = photo => './' + photo.file + '.webp';
const thumbnail = photo => photo.file.startsWith('weihnachten/') ? './' + photo.file + '-klein.webp' : full(photo);
const dayBreak = 7;

export function mountGallery(panel, t, lang) {
  const content = panel.querySelector('.album-content');
  const label = t(['Foto vergrößern', 'Enlarge photo', '放大照片']);
  const date = i => i < dayBreak ? t(['24. Dezember','24 December','12 月 24 日']) : t(['25. Dezember','25 December','12 月 25 日']);
  const clock = photo => photo.time + (lang === 'de' ? ' Uhr' : '');
  function figure(photo, i) {
    const [title, description] = t(photo.text);
    const small = thumbnail(photo);
    const wide = small !== full(photo) ? `<source media="(min-width:60rem)" srcset="${small} 480w, ${full(photo)} ${photo.width}w" sizes="(max-width:75rem) 42vw, 520px">` : '';
    return `<figure>
      <button type="button" class="album-photo" data-photo="${i}" aria-haspopup="dialog" aria-label="${label} · ${title}">
        <picture>${wide}<img src="${small}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async" alt="${title}"></picture>
        <span aria-hidden="true">+</span>
      </button>
      <figcaption>
        <div class="album-meta"><time datetime="${photo.time}">${clock(photo)}</time><span>${String(i+1).padStart(2,'0')} / ${photos.length}</span></div>
        <h3>${title}</h3>
        <p>${description}</p>
      </figcaption>
    </figure>`;
  }
  function chapter(start, end, heading) {
    return `<section class="album-chapter">
      <div class="album-day"><h2>${heading}</h2><span>${date(start)}</span></div>
      <div class="album-grid">${photos.slice(start,end).map((photo,j)=>figure(photo,start+j)).join('')}</div>
    </section>`;
  }
  content.innerHTML = `
    <p class="album-intro">${t([
      'Wie aus zwei Stücken Rind, einem Bräter voller Gemüse und drei Reihen Klößen unser Weihnachtsessen wurde.',
      'How two pieces of beef, a pan of vegetables and three rows of potato dumplings became our Christmas dinner.',
      '两块牛肉、满满一锅蔬菜和三排土豆团子，是怎样变成我们这顿圣诞大餐的？'
    ])}</p>
    ${chapter(0, dayBreak, t(['Heiligabend','Christmas Eve','平安夜']))}
    ${chapter(dayBreak, photos.length, t(['Erster Feiertag','Christmas Day','圣诞节']))}
    <button type="button" class="album-fold">${t(['Galerie schließen','Close gallery','收起影集'])} ↑</button>`;
  content.querySelector('.album-fold').onclick = () => {
    panel.open = false;
    const summary = panel.querySelector('summary');
    summary.focus({preventScroll:true});
    summary.scrollIntoView({block:'start'});
  };
  const viewer = document.createElement('dialog');
  viewer.id = 'roast-viewer';
  viewer.setAttribute('aria-labelledby','album-caption');
  viewer.setAttribute('aria-describedby','album-info');
  viewer.innerHTML = `
    <div class="viewer-bar">
      <span data-position></span><span class="album-date"></span>
      <button type="button" data-close autofocus aria-label="${t(['Schließen','Close','关闭'])}">×</button>
    </div>
    <div class="viewer-stage"><img alt="" draggable="false"></div>
    <div class="viewer-controls">
      <button type="button" data-prev aria-label="${t(['Vorheriges Foto','Previous photo','上一张'])}">←</button>
      <span>${t(['Wischen oder Pfeile nutzen','Swipe or use arrows','左右滑动或使用箭头'])}</span>
      <button type="button" data-next aria-label="${t(['Nächstes Foto','Next photo','下一张'])}">→</button>
    </div>
    <div class="album-caption" aria-live="polite" aria-atomic="true">
      <h3 id="album-caption"></h3><p id="album-info"></p>
    </div>`;
  panel.after(viewer);
  const el = selector => viewer.querySelector(selector);
  const image = el('img');
  let position = 0;
  let opener;
  function show(index) {
    position = (index + photos.length) % photos.length;
    const photo = photos[position];
    const [title, description] = t(photo.text);
    image.alt = title;
    image.onerror = () => {
      image.onerror = null;
      if (thumbnail(photo) !== full(photo)) image.src = thumbnail(photo);
    };
    image.src = full(photo);
    el('[data-position]').textContent = (position + 1) + ' / ' + photos.length;
    el('.album-date').textContent = date(position) + ' · ' + clock(photo);
    el('#album-caption').textContent = title;
    el('#album-info').textContent = description;
    viewer.scrollTop = 0;
  }
  content.addEventListener('click', event => {
    const button = event.target.closest('[data-photo]');
    if (!button) return;
    opener = button;
    show(Number(button.dataset.photo));
    viewer.showModal();
  });
  el('[data-close]').onclick = () => viewer.close();
  el('[data-prev]').onclick = () => show(position - 1);
  el('[data-next]').onclick = () => show(position + 1);
  viewer.onclose = () => {
    if (opener?.isConnected) opener.focus({preventScroll:true});
  };
  viewer.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(position + (event.key === 'ArrowRight' ? 1 : -1));
    }
  };

  // Leave vertical scrolling, pinch zoom and small taps to the browser.
  const stage = el('.viewer-stage');
  let start;
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { start = null; });
  stage.addEventListener('touchend', event => {
    const from = start;
    start = null;
    if (!from || event.touches.length || event.changedTouches.length !== 1) return;
    const to = event.changedTouches[0];
    const dx = to.clientX - from.clientX;
    const dy = to.clientY - from.clientY;
    if (to.identifier === from.identifier && Math.abs(dx) >= 44 && Math.abs(dx) > 1.4 * Math.abs(dy)) {
      show(position + (dx < 0 ? 1 : -1));
    }
  }, {passive:true});
}
