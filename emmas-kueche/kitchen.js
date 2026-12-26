import {moments as existingMoments} from './moments.js?v=baggers-2';
import {recipes as existingRecipes} from './recipes.js?v=baggers-2';
import {roast, roastMoments, dayAfter} from './rinderbraten.js?v=day-after-1';

const recipes = {...existingRecipes, rinderbraten:roast};
const moments = {...existingMoments, rinderbraten:roastMoments};

const $ = id => document.getElementById(id);
const languages = ['de', 'en', 'zh'];
const requested = new URL(location.href).searchParams.get('lang');
let lang = languages.includes(requested) ? requested : 'de';
const t = values => values[languages.indexOf(lang)];
const words = {
  kicker: ['Das offene Kochbuch', 'The open cookbook', '大家的食谱'],
  name: ['Emmas Küche', 'Emma’s Kitchen', '艾玛的厨房'],
  subtitle: ['Was kochen wir heute?', 'What shall we cook today?', '今天做什么好吃的？'],
  table: ['Am gemeinsamen Tisch', 'Around the table', '围坐一桌'],
  invitation: ['Was ist dein Lieblingsgericht?', 'What’s your favourite dish?', '你最喜欢哪道菜？'],
  explain: ['Teile dein Rezept auf Wunsch mit einem eigenen Foto. Nach der Freigabe erscheint es auch hier.', 'Share your recipe and, if you like, a photo you took of your dish. It will appear here after review.', '分享你的食谱，还可以附上自己拍摄的菜品照片。审核通过后也会在这里展示。'],
  submit: ['Eigenes Rezept einreichen', 'Submit a recipe', '提交食谱'],
  discuss: ['Im Forum öffnen', 'Open in forum', '在论坛中打开'],
  forum: ['Alle Rezepte im Forum', 'All recipes in the forum', '论坛里的所有食谱'],
  return: ['Zur Startseite', 'Back home', '返回首页'],
  back: ['Alle Rezepte', 'All recipes', '全部菜谱'],
  read: ['Rezept öffnen', 'View recipe', '查看食谱'],
  ingredients: ['Zutaten', 'Ingredients', '食材'],
  batch: ['Rezeptmenge', 'Batch size', '食材用量'],
  original: ['Originalmenge', 'Original batch', '原始用量'],
  reset: ['Häkchen löschen', 'Clear ticks', '取消勾选'],
  prep: ['Zubereitung', 'Method', '做法'],
  tip: ['Küchentipp', 'Kitchen tip', '厨房小窍门'],
  print: ['Drucken', 'Print', '打印'],
  cook: ['Kochmodus starten', 'Start cooking', '开始烹饪'],
  step: ['Schritt', 'Step', '步骤'],
  prev: ['Zurück', 'Back', '上一步'],
  next: ['Weiter', 'Next', '下一步'],
  done: ['Fertig', 'Done', '完成'],
  close: ['Kochmodus schließen', 'Close cooking mode', '关闭烹饪模式'],
  preview: ['In der Vorschau ist das Forum schreibgeschützt.', 'The forum is read-only in this preview.', '预览模式下论坛只读。'],
  unavailable: ['Die Rezepte aus dem Forum sind gerade nicht erreichbar.', 'Forum recipes are temporarily unavailable.', '暂时无法访问论坛食谱。']
};
const say = key => t(words[key]);
const states = new Map(Object.keys(recipes).map(id => [id, {scale:1, checked:new Set(), step:0, scene:0, replies:[]}]));
const dialog = document.querySelector('dialog[aria-labelledby="step-title"]');
let selected, community = [], status = '';
const board = () => '/forum/?category=kitchen&lang=' + lang;

function renderCommunity() {
  $('forum').href = board();
  $('forum').textContent = say('forum') + ' →';
  $('submit').href = board() + '&new=recipe';
  $('submit').hidden = status !== '';
  $('notice').hidden = status === '';
  $('notice').textContent = status ? say(status) : '';
  $('contributions').replaceChildren();
  for (const item of community) {
    const link = document.createElement('a');
    link.href = board() + '&thread=' + encodeURIComponent(item.id);
    link.textContent = say('discuss') + ' →';
    const details = document.createElement('details');
    const title = document.createElement('summary');
    const body = document.createElement('p');
    title.textContent = item.title;
    if (item.photo === true) {
      const image = new Image(960,720);
      image.loading = 'lazy';
      image.decoding = 'async';
      image.alt = item.title;
      image.addEventListener('error', () => image.remove(), {once:true});
      image.src = '/api/forum?photo=' + encodeURIComponent(item.id);
      title.prepend(image);
    }
    body.textContent = item.text;
    for (const element of [title, body]) {
      element.dir = 'auto';
      if (languages.includes(item.language)) element.lang = item.language;
    }
    details.append(title, body, link);
    const row = document.createElement('li');
    row.append(details);
    $('contributions').append(row);
  }
}

async function loadCommunity() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('/api/forum?category=kitchen&page=1', {
      cache:'no-store', signal:controller.signal
    });
    const data = await response.json();
    community = [];
    if (data.preview === true) status = 'preview';
    else if (response.ok && data.available === true && data.category === 'kitchen' && Array.isArray(data.threads)) {
      status = '';
      community = data.threads.filter(item => item && typeof item.id === 'string' &&
        typeof item.title === 'string' && typeof item.text === 'string' && !item.id.startsWith('ttk-')).slice(0,6);
    } else status = 'unavailable';
  } catch {
    community = [];
    status = 'unavailable';
  } finally {
    clearTimeout(timeout);
    renderCommunity();
  }
}

function scaleAmount(qty, scale) {
  if (qty === null) return '';
  const parts = Array.isArray(qty) ? qty : [qty];
  return parts.map(n => {
    const v = n * scale;
    return (Math.floor(v) || '') + ['', '¼', '½', '¾'][(v % 1) * 4];
  }).join('–') + ' ';
}

function stepText(index) {
  const recipe = recipes[selected];
  const state = states.get(selected);
  if (selected === 'spaghetti' && index === 2 && state.replies[0] === 1) {
    return t([
      'Deine Zwiebel ist schon braun. Falls noch nicht geschehen, gib Knoblauch, Tomaten und Soße direkt zusammen dazu. Überspring das weitere Anbraten.',
      'Your onion is already brown. If you haven’t yet, add the garlic, tomatoes and sauce together now. Skip further frying.',
      '你的洋葱已经焦黄。如果还没放蒜、番茄和酱，现在就一起加进去，省去继续翻炒的步骤。'
    ]);
  }
  const body = t(recipe.steps[index])[1];
  const weight = recipe.weights?.[index + 1];
  if (!weight) return body;
  const value = t([`${weight.grams} g (gewogen)`, `${weight.grams} g (measured)`, `${weight.grams} 克（实测）`]);
  const context = t(['Unser damaliger Versuch mit der Originalmenge, kein Zielgewicht:',
    'Our original batch observation, not a target weight:', '当时原始份量的记录，并非目标重量：']);
  return body + ' ' + context + ' ' + t(weight.label) + ' · ' + value;
}

function fillQuantities() {
  const state = states.get(selected);
  const items = recipes[selected].ingredients;
  document.querySelectorAll('[data-scale]').forEach(btn =>
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.scale) === state.scale)));
  const amounts = document.querySelectorAll('#list b');
  amounts.forEach((el, i) => {
    const [qty, ...labels] = items[i];
    el.textContent = scaleAmount(qty, state.scale);
    let label = t(labels);
    if (selected === 'baggers' && i === 2 && state.scale === .5) label = t(['Ei','egg','个鸡蛋']);
    if (selected === 'spaghetti' && i === 2 && state.scale === 2) label = t(['mittelgroße rote Zwiebeln','medium red onions','个中等大小的红洋葱']);
    el.nextElementSibling.textContent = label;
  });
  updateAdvice(state.scene);
  const serving = $('batch-note');
  document.querySelectorAll('.method li p').forEach((el, i) => { el.textContent = stepText(i); });
  serving.textContent = selected === 'spaghetti' ? t(['Für rund ', 'Serves about ', '约 ']) +
    scaleAmount([3,4],state.scale).trim() + t([' Portionen','',' 人份']) : '';
  if (selected === 'rinderbraten') {
    const count = items[7][0] * state.scale;
    serving.textContent = t([
      `${count} Klöße. Passe die Wassermenge an deinen Bräter an. Die Garzeit hängt von der Dicke des Fleisches ab.`,
      `${count} dumplings. Adjust water to the pan. Cooking time depends on the thickness of the beef.`,
      `${count} 个土豆团子。按锅的大小调整水量，炖制时间取决于牛肉厚度。`
    ]);
  }
  $('count').textContent = state.checked.size + ' / ' + items.length;
  $('reset').disabled = !state.checked.size;
  $('print-amount').textContent = say('batch') + ' × ' + (state.scale === .5 ? '½' : state.scale);
}

function showStep() {
  const steps = recipes[selected].steps;
  const index = states.get(selected).step;
  $('counter').textContent = say('step') + ' ' + (index + 1) + ' / ' + steps.length;
  $('step-title').textContent = t(steps[index])[0];
  $('step-text').textContent = stepText(index);
  $('prev').textContent = '← ' + say('prev');
  $('prev').disabled = index === 0;
  $('next').textContent = index === steps.length - 1 ? say('done') + ' ✓' : say('next') + ' →';
  stepExtras(index);
  showHelp(index + 1);
  const items = recipes[selected].used[index];
  const list = $('step-list');
  list.hidden = items.length === 0;
  list.querySelector('summary').textContent = say('ingredients') + ' · ' + items.length;
  list.querySelector('ul').replaceChildren(...items.map(i => {
    const row = document.createElement('li');
    row.textContent = $('list').children[i].textContent;
    return row;
  }));
  dialog.scrollTop = 0;
}
$('next').onclick = () => {
  const state = states.get(selected);
  if (state.step + 1 < recipes[selected].steps.length) {
    state.step++;
    showStep();
  } else {
    state.step = 0;
    dialog.close();
  }
};
$('prev').onclick = () => {
  const state = states.get(selected);
  if (state.step > 0) state.step--;
  showStep();
};

const labels = {
  eyes:['Mit eigenen Augen','See for yourself','看图下厨'],
  help:['Am Herd','At the stove','灶台旁'],
  choose:['Was siehst du?','What do you see?','你看到了什么？'],
  jump:['Weiter bei Schritt','Cook from step','跳到步骤'],
  photos:['Küchenfotos','Kitchen photos','烹饪实拍'],
  credit:['Die Titelbilder von Baggers und Spaghetti wurden mit KI bearbeitet. Alle Fotos vom Rinderbraten und sämtliche Schrittbilder stammen direkt aus unserer Küche.','The pancake and spaghetti covers were edited with AI. All roast photos and all step photos were taken in our kitchen.','土豆饼和意面的封面经过 AI 修饰。炖牛肉的全部照片和所有菜谱的步骤图均为自家厨房实拍。'],
  roastCredit:['Am Weihnachtstisch und in der Küche fotografiert. Fürs Kochbuch zugeschnitten und in Licht, Farbe und Schärfe angepasst.','Photographed in our kitchen and at our Christmas table. Cropped and adjusted for light, colour and sharpness.','在厨房和圣诞餐桌上实拍，仅裁剪并调整了明暗、色彩和锐度。'],
  rinderbraten:['Rinderbraten auf dem Holzbrett neben einer gesprenkelten Kanne mit dunkler Soße','Roast beef on a wooden board beside a speckled jug of dark gravy','木砧板上的炖牛肉，旁边是装满深色肉汁的斑点瓷壶'],
  baggers:['Goldbrauner Bagger mit Kräuterquark und Apfelmus','A golden potato pancake with herb quark and apple sauce','金黄的土豆饼配香草夸克乳酪和苹果泥'],
  spaghetti:['Spaghetti mit stückiger Tomatensoße in einer blau geblümten Schale','Spaghetti in chunky tomato sauce in a blue floral bowl','蓝花碗里的番茄意面'],
  zoom:['Detail ansehen','Zoom in','查看细节'],
  zoomOut:['Ganzes Bild ansehen','Show whole photo','查看完整照片']
};
const word = key => t(labels[key]);
// Documentary photos are separate from ingredient quantities: they record one real batch.
function gardenStory() {
  if (selected !== 'spaghetti') return '';
  const state = states.get(selected);
  return `<div class="garden-story">
    <figure class="garden-harvest">
      <img src="./gartenernte-small.webp" srcset="./gartenernte-small.webp 480w, ./gartenernte.webp 960w"
        sizes="(max-width:48rem) 84vw, 400px" width="960" height="681" loading="lazy" decoding="async"
        alt="${t(['Sieben kleine Gartentomaten und gehackter Knoblauch auf dem Schneidebrett','Seven small garden tomatoes and chopped garlic on the cutting board','砧板上的七颗自家小番茄和切好的蒜'])}">
      <figcaption><strong>${t(['Vom Garten aufs Brett','From garden to board','从菜园到砧板'])}</strong>
        ${t(['Unsere Ernte am 16.09.2026. Die Mengen für deine Portionen stehen unten.','Our harvest on 16 September 2026. See below for quantities for your batch.','2026 年 9 月 16 日的收获。你的份量请看下方食材表。'])}</figcaption>
    </figure>
    <details class="garden-origin" ${state.gardenOpen ? 'open' : ''}>
      <summary>${t(['Angefangen hat es mit zwei Tomaten','It started with two tomatoes','故事从两颗番茄开始'])}</summary>
      <figure>
        <img data-src="./tomaten-vorrat-small.webp" data-srcset="./tomaten-vorrat-small.webp 480w, ./tomaten-vorrat.webp 800w"
          sizes="(max-width:48rem) 84vw, 400px" width="800" height="546" decoding="async"
          alt="${t(['Zwei kleine Tomaten neben roten Zwiebeln im Netz in einer Schale','Two small tomatoes beside red onions in a mesh bag in a bowl','碗里两颗小番茄，旁边是网袋装的红洋葱'])}">
        <figcaption>${t(['Zuerst lagen zwei Tomaten beim Zwiebelvorrat. Dann fanden wir weitere im Garten. Die Pizzasoße aus dem Vorrat blieb unsere Basis.','We first found two tomatoes beside the onions, then more in the garden. Pantry pizza sauce remained our base.','起初洋葱旁只有两颗番茄，后来又在菜园找到了一些。酱底仍用家里现成的披萨酱。'])}</figcaption>
      </figure>
    </details>
  </div>`;
}
function connectGardenStory() {
  const origin = document.querySelector('.garden-origin');
  if (!origin) return;
  const state = states.get(selected);
  const reveal = () => {
    state.gardenOpen = origin.open;
    if (!origin.open) return;
    const img = origin.querySelector('img');
    if (img.dataset.src) {
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src;
      delete img.dataset.srcset;
    }
  };
  origin.addEventListener('toggle',reveal);
  for (const img of document.querySelectorAll('.garden-story img')) {
    img.onerror = () => { img.hidden = true; };
  }
  reveal();
}
function dishImage(id) {
  return `<img class="plate" width="1080" height="720" src="./${id}.webp" alt="${word(id)}">`;
}
function useFallbacks(scope) {
  for (const img of scope.querySelectorAll('img.plate')) {
    const fallback = () => {
      img.onerror = null;
      const photo = img.closest('.rinderbraten');
      if (!photo) img.classList.add('drawing');
      img.src = img.src.replace(/\.webp$/, photo ? '.jpg' : '.svg');
    };
    img.onerror = fallback;
    if (img.complete && !img.naturalWidth) fallback();
  }
}
function advice(index) {
  const state = states.get(selected);
  const choice = moments[selected][index].choices[state.replies[index]];
  return choice ? t(choice[1]).replace('{n}', recipes.spaghetti.ingredients[7][0] * state.scale) : '';
}

function updateAdvice(index) {
  const chosen = states.get(selected).replies[index];
  for (const block of document.querySelectorAll('[data-guidance="' + index + '"]')) {
    for (const button of block.querySelectorAll('[data-choice]')) {
      button.setAttribute('aria-pressed',String(Number(button.dataset.choice) === chosen));
    }
    const result = block.querySelector('[role=status]');
    const message = advice(index);
    if (result.textContent !== message) result.textContent = message;
  }
}
function guidance(index, compact=false) {
  const item = moments[selected][index];
  const box = document.createElement('div');
  box.dataset.guidance = index;
  box.innerHTML = `<div class="observation">
    <button class="detail ${item.fullFrame ? 'full-frame' : ''} ${item.turn === 'left' ? 'turn-left' : ''}" type="button" aria-label="${t(item.label)} · ${word('zoom')}" aria-pressed="false">
      <img class="scene-photo" alt="${t(item.alt)}" src="./${item.photo}.webp" decoding="async"
        ${item.responsive ? `srcset="./${item.photo}-small.webp 480w, ./${item.photo}.webp 960w" sizes="(max-width:48rem) 92vw, 440px" width="960" height="972"` : item.turn === 'left' ? 'width="540" height="720"' : ''}>
      <span aria-hidden="true">+</span>
    </button>
    <div class="decision">
      <h3>${t(item.question)}</h3>
      ${compact ? '' : '<p>' + t(item.note) + '</p>'}
      <div class="options" role="group" aria-label="${t(item.question)}">
        ${item.choices.map(([label],i)=>`<button data-choice="${i}" type="button">${t(label)}</button>`).join('')}
      </div>
      <div class="answer" role="status" aria-atomic="true"></div>
    </div>
  </div>`;
  const detail = box.querySelector('.detail');
  const img = detail.querySelector('img');
  img.style.objectPosition = item.turn === 'left' ? 'center' : item.focus;
  img.style.transformOrigin = item.turn === 'left' ? 'center' : item.focus;
  img.onerror = () => {
    detail.hidden = true;
    detail.parentElement.classList.add('text-only');
  };
  detail.onclick = () => {
    const zoom = detail.getAttribute('aria-pressed') !== 'true';
    detail.setAttribute('aria-pressed',String(zoom));
    detail.setAttribute('aria-label', t(item.label) + ' · ' + word(zoom ? 'zoomOut' : 'zoom'));
    detail.querySelector('span').textContent = zoom ? '−' : '+';
  };
  for (const button of box.querySelectorAll('[data-choice]')) {
    button.onclick = () => {
      states.get(selected).replies[index] = Number(button.dataset.choice);
      updateAdvice(index);
      if (selected === 'spaghetti' && index === 0) {
        document.querySelectorAll('.method li p')[2].textContent = stepText(2);
      }
    };
  }
  return box;
}

function setScene(index) {
  const state = states.get(selected);
  state.scene = index;
  for (const button of $('moments').querySelectorAll('[data-scene]')) {
    button.setAttribute('aria-pressed',String(Number(button.dataset.scene) === index));
  }
  $('scene-body').replaceChildren(guidance(index));
  $('to-step').textContent = word('jump') + ' ' + moments[selected][index].step + ' →';
  updateAdvice(index);
}

function showHelp(step) {
  const panel = $('step-help');
  panel.open = false;
  panel.querySelector('summary').textContent = word('help') + ' · ' + word('choose');
  const target = panel.querySelector('div');
  target.replaceChildren();
  moments[selected].forEach((item,i) => {
    if (item.step !== step) return;
    target.appendChild(guidance(i,true));
    updateAdvice(i);
  });
  panel.hidden = !target.childElementCount;
}

function longLife() {
  const title = t(['Lange Nudeln, langes Leben!', 'Long noodles, long life!', '面条长，寿命长！']);
  const rule = t(['Auf keinen Fall die Spaghetti schneiden oder brechen! Stell sie im Ganzen in den Topf. Sobald sie unten weich werden, lass sie langsam ins Wasser gleiten.',
    'Never cut or snap the spaghetti! Stand it whole in the pot and ease it into the water as it softens.',
    '面条千万别剪，也别折！整把放入锅里，等下端变软，再慢慢把面条滑入水中。']);
  const story = t(['In China gibt es zum Geburtstag oft lange Nudeln als Wunsch für ein langes Leben. Heute kommt dieser Glückwunsch mit italienischen Spaghetti auf deinen Teller.',
    'In China, a bowl of birthday noodles carries a wish for a long life. Today a strand of Italian spaghetti brings that wish to your table.',
    '生日吃长寿面，寄托着健康长寿的心愿。今天就让一根长长的意大利面，把这份祝福送到你的餐桌上。']);
  return `<div class="long-life">
    <strong>${title}</strong>${rule}
    <details>
      <summary><span lang="zh-Hans">长寿面</span> · chángshòu miàn</summary>
      <svg viewBox="0 0 310 78" aria-hidden="true" fill="none" stroke-linecap="round" stroke-width="4">
        <path stroke="#ffda8b" pathLength="1" d="M8 37C47 68 45 4 83 16S136 73 156 39S123 8 103 34S62 72 56 48S98 5 145 41S192 9 216 15S203 53 239 50Q288 45 259 36T249 50"/>
        <path stroke="#ffeed2" fill="#cd562f" d="M206 47h94q-9 24-47 24t-47-24z"/>
        <path stroke="#ffeed2" d="M249 37l43-29m-36 32 41-25"/>
      </svg>
      <div>${story}</div>
    </details>
  </div>`;
}

// Single visual timer for the first check. A deadline avoids accumulating interval drift.
let deadline = 0, tick = 0;
function clearCheck() {
  clearInterval(tick);
  deadline = 0;
}
function panClock() {
  const box = document.createElement('div');
  box.className = 'pan-clock';
  box.innerHTML = `<button type="button" id="pan-toggle"></button><span id="pan-time" role="timer"></span>
    <div id="pan-message" role="status"></div>`;
  const button = box.querySelector('button');
  const message = box.querySelector('[role=status]');
  const time = box.querySelector('[role=timer]');
  const show = () => {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    time.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2,'0');
    if (!left) {
      clearCheck();
      button.textContent = t(['Noch mal starten','Restart','重新计时']);
      message.textContent = t(['Jetzt die Unterseite prüfen. Erst wenden, wenn sie goldbraun ist.', 'Check underneath now. Flip only when golden brown.', '现在看一下底面，煎至金黄再翻面。']);
    }
  };
  function idle() {
    clearCheck();
    time.textContent = '3:00';
    button.textContent = t(['Bratkontrolle starten','Start frying timer','开始计时']);
    message.textContent = t(['Sichtbare Erinnerung ohne Ton. Läuft nur in diesem Schritt. Bleib an der Pfanne.', 'Visual reminder only while this step is open. Stay with the pan.', '仅在此步骤打开时显示，无声音提醒。请留在锅旁。']);
  }
  idle();
  button.onclick = () => {
    if (deadline) return idle();
    deadline = Date.now() + 180000;
    button.textContent = t(['Abbrechen','Cancel','取消']);
    show();
    tick = setInterval(show, 250);
  };
  return box;
}
dialog.addEventListener('close',clearCheck);

function safetySource() {
  const label = t([
    'Bundesinstitut für Risikobewertung (BfR) · Speisen sicher kühlen und erhitzen',
    'German Federal Institute for Risk Assessment (BfR) · Cooling and reheating food (German)',
    '德国联邦风险评估研究所（BfR）· 食物冷却与加热指南（德文）'
  ]);
  return `<a class="bfr-source" href="https://www.bfr.bund.de/fragen-und-antworten/thema/lebensmittelinfektionen-im-privathaushalt-quellen-erkennen-risiken-vermeiden/" target="_blank" rel="noopener noreferrer" hreflang="de">${label} ↗</a>`;
}

function stepExtras(index) {
  clearCheck();
  const extra = $('step-extra');
  extra.replaceChildren();
  if (selected === 'rinderbraten' && (index === 4 || index === 5)) extra.innerHTML = safetySource();
  if (selected === 'spaghetti' && index === 3) extra.innerHTML = longLife();
  if (selected === 'baggers' && index === 5) extra.appendChild(panClock());
}
function jumpTo(element) {
  element.focus({preventScroll:true});
  element.scrollIntoView({block:'start'});
}

function startCooking() {
  $('step-list').open = false;
  showStep();
  dialog.showModal();
  $('next').focus({preventScroll:true});
  dialog.scrollTop = 0;
}
function showBook() {
  document.querySelector('h1').textContent = say('name');
  $('dishes').innerHTML = Object.entries(recipes).map(([id,r],i) =>
    `<a class="dish ${id}" href="#${id}">
      <div class="cloth">${dishImage(id)}</div>
      <div class="blurb">
        <p class="eyebrow">0${i+1} · ${t(r.label)}</p>
        <h2>${t(r.title)}</h2>
        <p class="timing">${t(r.time)} · ${t(r.note)}</p>
        <p class="description">${t(r.intro)}</p>
        <span class="read">${say('read')} →</span>
      </div>
    </a>`).join('');
  useFallbacks($('dishes'));
}
function familyTable() {
  // A report of one family meal, independent of the selected ingredient multiplier.
  return `<div id="family-table">
    <strong>${t(['Unsere Weihnachtsrunde · Originalmenge', 'Our Christmas table · Original batch', '我们的圣诞家宴 · 原配方用量'])}</strong>
    <p>${t([
      'Bei uns saßen sieben Erwachsene und ein Kind am Tisch. Drei Männer hatten ordentlich Appetit. Von den 3,92 kg Rind und 30 Klößen blieb trotzdem so viel übrig, dass alle Gäste etwas für den nächsten Tag mitnehmen konnten. Auch für uns war noch reichlich da.',
      'Seven adults and one child sat down to dinner. Three men had hearty appetites. Even so, with 3.92 kg of beef and 30 dumplings, every guest could take some home for the next day. We had plenty left too.',
      '我们家有七位大人和一个孩子一起吃圣诞大餐，其中三位男士胃口特别好。用了 3.92 千克牛肉，做了 30 个土豆团子，吃完还剩下不少。客人们都能带一份回去第二天吃，我们自己也留了不少。'
    ])}</p>
    <p>${t(['Reste gleich auf flache Behälter verteilen und wie in Schritt 5 zügig kühlen.', 'Divide leftovers into shallow containers straight away and chill promptly as in step 5.', '剩菜应立即分装到浅盒中，按第 5 步迅速冷却并冷藏。'])}</p>
  </div>`;
}

function dayAfterTip() {
  const d = dayAfter;
  return `<details id="rinderbraten-day-after" ${location.hash === '#rinderbraten-day-after' ? 'open' : ''}>
    <summary>
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 16h20c-1 6-4 9-10 9S3 22 2 16ZM22 16l7-5a1.65 1.65 0 0 1 1.5 2.9L21 19M7 12c-3-3 3-4 0-7m5 7c-3-3 3-5 0-9m5 9c-3-3 3-4 0-7"/>
      </svg>
      <span><span class="album-label">${t(d.label)} · <span lang="en">Day After Surviving</span></span>
        <span class="album-title">${t(d.title)}</span>
      </span>
      <span class="pan-time">${t(d.time)}</span>
    </summary>
    <div class="pan-recipe">
      <div class="pan-intro">
        <div class="pan-photos"></div>
        <p>${t(d.memory)}</p>
        <div class="pan-safety">
          <strong>${t(d.safe)}</strong>
          <p>${t(d.cooling)}</p>
          ${safetySource()}
        </div>
      </div>
      <div>
        <ol>${d.steps.map(([title,body]) => `<li><h3>${t(title)}</h3><p>${t(body)}</p></li>`).join('')}</ol>
        <p class="pan-heat">${t(d.hot)}</p>
      </div>
    </div>
  </details>`;
}

function connectDayAfter() {
  const tip = $('rinderbraten-day-after');
  let loaded = false;
  async function loadPhotos() {
    if (!tip.open || loaded) return;
    loaded = true;
    try {
      const {mountPanPhotos} = await import('./day-after.js?v=1');
      if (tip.isConnected) mountPanPhotos(tip, t);
    } catch {
      // Keep the text available offline and retry the gallery on reopening.
      loaded = false;
    }
  }
  loadPhotos();
  tip.addEventListener('toggle', () => {
    if (!tip.isConnected) return;
    loadPhotos();
    const hash = tip.open ? '#' + tip.id : '#rinderbraten';
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  });
}

function galleryHeader() {
  return `<details id="roast-gallery">
    <summary>
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <rect x="6" y="4" width="23" height="20" rx="3"/><path d="M6 19l7-7 6 6 4-4 6 6M2 9v16a3 3 0 0 0 3 3h19"/><circle cx="22" cy="10" r="2"/>
      </svg>
      <span><span class="album-label">${t(['Fotogalerie · 16 Bilder','Photo gallery · 16 photos','厨房影集 · 16 张照片'])}</span>
        <span class="album-title">${t(['Vom Schneidebrett zum Weihnachtstisch','From the chopping board to the Christmas table','从砧板到圣诞餐桌'])}</span>
      </span>
    </summary>
    <div class="album-content"></div>
  </details>`;
}

// Load even the captions only on demand. Leave the recipe usable if the album is offline.
function connectGallery(state) {
  const panel = $('roast-gallery');
  const content = panel.querySelector('.album-content');
  async function loadAlbum() {
    if (!panel.open || content.dataset.loaded || content.getAttribute('aria-busy') === 'true') return;
    content.setAttribute('aria-busy','true');
    content.textContent = t(['Fotos werden geladen …','Loading photos…','正在加载照片…']);
    try {
      const {mountGallery} = await import('./roast-gallery.js?v=album-2');
      if (!panel.isConnected || !panel.open) return;
      mountGallery(panel, t, lang);
      content.dataset.loaded = 'true';
    } catch {
      content.textContent = t(['Die Galerie lässt sich gerade nicht laden. Bitte lade die Seite erneut.','The gallery is unavailable. Please reload the page.','暂时无法加载影集，请刷新页面。']);
    } finally {
      content.removeAttribute('aria-busy');
    }
  }
  panel.addEventListener('toggle', () => {
    if (!panel.isConnected) return;
    state.galleryOpen = panel.open;
    if (panel.open) loadAlbum();
  });
  if (state.galleryOpen) panel.open = true;
}

function showRecipe() {
  const recipe = recipes[selected];
  const state = states.get(selected);
  $('recipe').innerHTML = `
    <a class="back" href="#buch">← ${say('back')}</a>
    <div class="lead ${selected}">
      <div><p class="eyebrow">${say('name')} · ${t(recipe.label)}</p>
        <h1 tabindex="-1">${t(recipe.title)}</h1>
        <p class="timing">${say('original')} · ${t(recipe.time)} · ${t(recipe.note)}</p>
        <p>${t(recipe.intro)}</p>
        <div class="actions"><button id="cook" class="action">${say('cook')} →</button><button id="to-list">${say('ingredients')} ↓</button><button id="print">${say('print')}</button></div>
      </div>
      <div class="cloth">${dishImage(selected)}</div>
    </div>
    ${selected === 'rinderbraten' ? galleryHeader() + dayAfterTip() : ''}
    <section id="moments" aria-labelledby="moment-title">
      <div class="scene-head">
        <h2 id="moment-title" tabindex="-1">${word('eyes')}</h2>
        <div class="scene-nav" role="group" aria-label="${word('photos')}">
          ${moments[selected].map((item,i)=>`<button type="button" data-scene="${i}">${t(item.label)}</button>`).join('')}
        </div>
      </div>
      <div id="scene-body"></div>
      <button type="button" id="to-step"></button>
    </section>
    <div class="columns">
      <section class="pantry">
        <h2 tabindex="-1" id="list-title">${say('ingredients')} <small id="count" aria-live="polite"></small></h2>
        ${gardenStory()}
        ${selected === 'rinderbraten' ? familyTable() : ''}
        <div id="amounts" role="group" aria-label="${say('batch')}">
          <span>${say('batch')}</span>
          <button data-scale=".5">½×</button><button data-scale="1">1×</button><button data-scale="2">2×</button>
        </div>
        <p id="print-amount"></p><p id="batch-note" aria-live="polite"></p>
        <div id="list">${recipe.ingredients.map((_,i) =>
          `<label><input type="checkbox" ${state.checked.has(i)?'checked':''}><span><b></b><span></span></span></label>`).join('')}</div>
        <button id="reset">${say('reset')}</button>
      </section>
      <section class="method">
        <h2>${say('prep')}</h2>
        <ol>${recipe.steps.map((step,n) => `<li><h3>${t(step)[0]}</h3><p></p>
          ${selected === 'rinderbraten' && (n === 4 || n === 5) ? safetySource() : ''}
          ${selected === 'spaghetti' && n === 3 ? longLife() : ''}
          ${moments[selected].map((item,i) => item.step === n+1 ?
            `<button class="shortcut" data-show="${i}">${t(item.label)} · ${word('choose')} ↑</button>` : '').join('')}
        </li>`).join('')}</ol>
        <aside><strong>${say('tip')}</strong> ${t(recipe.tip)}</aside>
      </section>
    </div>`;
  connectGardenStory();
  if (selected === 'rinderbraten') {
    connectGallery(state);
    connectDayAfter();
  }
  $('list').querySelectorAll('input').forEach((box,i) => {
    box.onchange = () => {
      if (box.checked) state.checked.add(i);
      else state.checked.delete(i);
      fillQuantities();
    };
  });
  document.querySelectorAll('[data-scale]').forEach(btn => {
    btn.onclick = () => { state.scale = Number(btn.dataset.scale); fillQuantities(); };
  });
  $('reset').onclick = () => {
    state.checked.clear();
    $('list').querySelectorAll('input').forEach(box => { box.checked = false; });
    fillQuantities();
    $('list').querySelector('input').focus({preventScroll:true});
  };
  $('to-list').onclick = () => jumpTo($('list-title'));
  for (const button of $('recipe').querySelectorAll('[data-show]')) {
    button.onclick = () => {
      setScene(Number(button.dataset.show));
      jumpTo($('moment-title'));
    };
  }
  $('print').onclick = () => window.print();
  useFallbacks($('recipe'));
  $('cook').onclick = startCooking;
  $('moments').querySelectorAll('[data-scene]').forEach(button => {
    button.onclick = () => setScene(Number(button.dataset.scene));
  });
  setScene(state.scene);
  $('to-step').onclick = () => {
    state.step = moments[selected][state.scene].step - 1;
    startCooking();
  };
  fillQuantities();
}

function render(navigate=false) {
  if (dialog.open) dialog.close();
  document.querySelectorAll('dialog.photo-viewer[open]').forEach(viewer => viewer.close());
  if (navigate) states.get('rinderbraten').galleryOpen = false;
  const showTip = location.hash === '#rinderbraten-day-after';
  const id = showTip ? 'rinderbraten' : location.hash.slice(1);
  selected = states.has(id) ? id : null;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.querySelector('nav').ariaLabel = t(['Sprache','Language','语言']);
  document.querySelectorAll('[data-lang]').forEach(btn =>
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
  document.title = (selected ? t(recipes[selected].title) + ' · ' : '') + say('name') + ' · TheTwoKings';
  for (const key of ['kicker','subtitle','table','invitation','explain','submit','return']) $(key).textContent = say(key);
  $('credit').textContent = word(selected === 'rinderbraten' ? 'roastCredit' : 'credit');
  if (!selected) $('credit').insertAdjacentHTML('beforeend', safetySource());
  $('home').href = '/?lang=' + lang + '#projekte';
  $('return').href = '/?lang=' + lang;
  $('close').setAttribute('aria-label', say('close'));
  $('book').hidden = !!selected;
  $('recipe').hidden = !selected;
  if (selected) showRecipe();
  else {
    $('recipe').replaceChildren();
    showBook();
  }
  renderCommunity();
  if (showTip && navigate) {
    jumpTo($('rinderbraten-day-after').querySelector('summary'));
  } else if (navigate) {
    $(selected ? 'recipe' : 'book').querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
document.querySelectorAll('[data-lang]').forEach(btn => btn.onclick = () => {
  lang = btn.dataset.lang;
  const url = new URL(location.href);
  url.searchParams.set('lang',lang);
  history.replaceState(null,'',url);
  render();
});
window.addEventListener('hashchange', () => render(true));
window.addEventListener('pageshow', event => { if (event.persisted) loadCommunity(); });
render(location.hash === '#rinderbraten-day-after');
loadCommunity();
