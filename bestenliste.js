(() => {
  'use strict';
  const names = {
    ballonfaehre: ['Ballonfähre', 'Balloon Ferry', '气球渡船'],
    'hinter-mauer': ['Hinter der Mauer', 'Beyond the Wall', '高墙之后'],
    'tor-balliste': ['Tor der Balliste', 'Ballista Gate', '弩炮之门'],
    'deck-frei': ['Deck frei!', 'Clear the deck!', '清空甲板！'],
    dosenkai: ['Dosenkai', 'Can Dock', '罐头码头'],
    'aussenriff-land': ['Außenriff · Landweg', 'Outer reef · Land route', '外礁 · 陆路'],
    'aussenriff-bridge': ['Außenriff · Brücke', 'Outer reef · Bridge', '外礁 · 桥线'],
    wuestenbogen: ['Wüstenbogen', 'Desert Bow', '沙漠射箭'],
    piratenjagd: ['Piratenjagd', 'Pirate Hunt', '海盗狩猎'],
    inselpfad: ['Die Gezeitenpost', 'The Tide Post', '潮汐邮局'],
    bojen: ['Samiinsels Bojenrunde', 'Sami Island buoy run', '萨米岛浮标挑战']
  };
  const hints = {
    ballonfaehre: ["Triff die drei Symbole.", "Hit the three symbols.", "依次击中三个符号。"],
    'hinter-mauer': ['Lass die Glocke mit möglichst wenigen Schüssen läuten.', 'Ring the bell in as few shots as possible.', '用尽量少的射击敲响港口钟。'],
    'tor-balliste': ['Triff alle drei wechselnden Zielringe mit möglichst wenigen Schüssen.', 'Hit all three shifting target rings in as few shots as possible.', '用尽量少的射击命中三个轮换靶环。'],
    'deck-frei': ['Fange den Dino in möglichst wenigen Anläufen.', 'Catch the dinosaur in as few attempts as possible.', '用尽量少的尝试次数捕获恐龙。'],
    dosenkai: ['Räume den Kai mit möglichst wenigen Würfen ab.', 'Clear the dock in the fewest throws.', '用最少的投掷次数清空码头。'],
    'aussenriff-land': ['Nur Lieferungen über den Landweg. Jeder Zug zählt, auch Warten.', 'Land-route deliveries only. Every turn counts, including waiting.', '仅比较陆路投递。等待也算一回合。'],
    'aussenriff-bridge': ['Nur Lieferungen über die Brücke. Jeder Zug zählt, auch Warten.', 'Bridge-route deliveries only. Every turn counts, including waiting.', '仅比较桥线投递。等待也算一回合。'],
    wuestenbogen: ['Drei Runden, je drei Treffer. Die kürzeste Gesamtzeit einschließlich Strafzeit gewinnt.', 'Three hits in each of three rounds. The shortest time including penalties wins.', '每轮命中三次，共三轮。总用时含罚时，越短越好。'],
    piratenjagd: ['Drei Fänge. Die kürzeste Spielzeit gewinnt.', 'Catch the dinosaur three times. The shortest play time wins.', '捕获恐龙三次，用时越短越好。'],
    inselpfad: ['Liefere den Brief mit möglichst wenigen Zügen ab. Warten zählt als Zug.', 'Deliver the letter in the fewest turns. Waiting counts as a turn.', '用最少的回合送达信件。等待也算一个回合。'],
    bojen: ['Triff alle drei Bojen der Reihe nach. Die kürzeste Zeit gewinnt.', 'Hit all three buoys in order. The shortest time wins.', '按顺序击中三个浮标，用时越短越好。']
  };
  const copy = {
    board: ['Bestenliste', 'Leaderboard', '排行榜'],
    ready: ['Ergebnis & Bestenliste', 'Result & leaderboard', '成绩与排行榜'],
    close: ['Schließen', 'Close', '关闭'],
    top: ['Top 20 · letzte 90 Tage', 'Top 20 · last 90 days', '最近 90 天前 20 名'],
    wait: ['Platzierungen werden geladen …', 'Loading rankings…', '正在加载排名…'],
    empty: ['Noch keine Ergebnisse.', 'Be the first to make the board.', '尚无成绩，期待第一个上榜的人。'],
    failed: ['Die Bestenliste ist gerade nicht erreichbar.', 'The leaderboard is currently unavailable.', '排行榜暂时无法访问。'],
    retry: ['Erneut laden', 'Reload', '重新加载'],
    share: ['Mein Ergebnis veröffentlichen', 'Publish my result', '发布我的成绩'],
    yours: ['Dein Ergebnis', 'Your result', '你的成绩'],
    onePass: ['Anlauf', 'attempt', '次尝试'],
    passes: ['Anläufe', 'attempts', '次尝试'],
    oneThrow: ['Wurf', 'throw', '次投掷'],
    throws: ['Würfe', 'throws', '次投掷'],
    turns: ['Züge', 'turns', '回合'],
    choose: ['Wähle deinen Spielnamen', 'Choose your player name', '选择你的游戏昵称'],
    first: ['Erster Namensteil', 'First part of name', '昵称前半部分'],
    last: ['Zweiter Namensteil', 'Second part of name', '昵称后半部分'],
    consent: ['Spielname und Ergebnis sind 90 Tage öffentlich. Auf diesem Gerät kannst du deinen Eintrag löschen.', 'Your player name and result are public for 90 days. You can delete your entry on this device.', '昵称和成绩将公开 90 天。你可以在此设备上删除自己的记录。'],
    saved: ['Dein Ergebnis wurde veröffentlicht.', 'Your result has been published.', '你的成绩已发布。'],
    removed: ['Eintrag gelöscht.', 'Entry removed.', '记录已删除。'],
    mine: ['Meine Einträge auf diesem Gerät', 'My entries on this device', '本设备提交的记录'],
    remove: ['Löschen', 'Delete', '删除'],
    busy: ['Bitte kurz warten …', 'One moment…', '请稍候…'],
    error: ['Aktion nicht bestätigt. Bitte erneut versuchen.', 'Action not confirmed. Please try again.', '未能确认操作，请再试一次。'],
    limit: ['Die Liste erhält gerade viele Einträge. Versuche es später erneut.', 'The board is receiving many entries. Try again later.', '提交过于频繁，请稍后再试。'],
    legal: ['Impressum', 'Legal notice', '网站信息'],
    private: ['Datenschutz', 'Privacy', '隐私政策'],
    temp: ['Der Browser kann den Löschschlüssel nur bis zum Schließen dieser Seite behalten.', 'This browser can keep your deletion key only until you leave the page.', '此浏览器关闭页面后将无法保留删除密钥。']
  };
  // Fixed, language-independent aliases keep public names free of personal contact information.
  const colors = 'Amber Aqua Azure Coral Copper Crimson Flint Gold Indigo Jade Lilac Mint Pearl Ruby Silver Teal'.split(' ');
  const animals = 'Alpaca Badger Bison Cobra Comet Dino Falcon Gecko Heron Koala Lynx Manta Otter Panda Raven Tiger'.split(' ');
  const aliasName = code => colors[code >> 4] + ' ' + animals[code % 16];
  const lang = () => ({ en: 1, zh: 2 }[document.documentElement.lang.split('-')[0]] || 0);
  const t = key => copy[key][lang()];
  const receiptPrefix = 'ttk-ranking-v1:';
  const lifetime = 90 * 86400000;
  const receipts = new Map();
  const results = new Map();
  const dialog = document.createElement('dialog');
  dialog.id = 'ttk-ranking';
  dialog.setAttribute('aria-labelledby', 'ranking-name');
  dialog.innerHTML = `
    <header><h2 id="ranking-name"></h2><button type="button" class="ranking-close"></button></header>
    <p class="ranking-rule"></p>
    <form class="ranking-form" hidden>
      <p class="ranking-score"></p>
      <fieldset><legend></legend><div class="ranking-alias"><select name="first"></select><select name="last"></select></div></fieldset>
      <p class="ranking-consent"></p><button class="ranking-submit" type="submit"></button>
    </form>
    <p class="ranking-status" tabindex="-1" role="status" aria-atomic="true"></p>
    <h3 class="ranking-top"></h3><div class="ranking-rows" aria-live="polite"></div>
    <section class="ranking-mine" hidden><h3></h3><ul></ul></section>
    <a class="ranking-private" href="/datenschutz"></a>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const form = find('form');
  const publicRows = find('.ranking-rows');
  const mine = find('.ranking-mine');
  const status = find('.ranking-status');
  const first = form.elements.first;
  const last = form.elements.last;
  for (const [select, labels] of [[first, colors], [last, animals]]) {
    labels.forEach((label, index) => select.add(new Option(label, index)));
  }
  let active;
  let loaded; // undefined while loading, null after a failed read
  let version = 0;
  let busy = false;
  let temporary = false;
  let notice;
  let previousLanguage = lang();

  function format(board, value) {
    if (board === 'deck-frei') return value + ' ' + t(value === 1 ? 'onePass' : 'passes');
    if (board === 'dosenkai' || board === 'ballonfaehre' || board === 'hinter-mauer' || board === 'tor-balliste') return value + ' ' + t(value === 1 ? 'oneThrow' : 'throws');
    if (board === 'inselpfad' || board.startsWith('aussenriff-')) return value + ' ' + t('turns');
    return Math.floor(value / 60000) + ':' + String(Math.floor(value / 1000) % 60).padStart(2, '0')
      + (lang() === 0 ? ',' : '.') + String(value % 1000).padStart(3, '0');
  }
  function triggers() {
    document.querySelectorAll('[data-game-legal]').forEach(a => {
      a.textContent = t(a.dataset.gameLegal === 'legal' ? 'legal' : 'private');
    });
    document.querySelectorAll('[data-ranking]').forEach(button => {
      button.textContent = t(results.has(button.dataset.ranking) ? 'ready' : 'board');
      button.setAttribute('aria-haspopup', 'dialog');
    });
  }
  function readReceipts() {
    const cutoff = Date.now() - lifetime;
    for (const [key, r] of receipts) if (r.date <= cutoff) receipts.delete(key);
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(receiptPrefix)) continue;
        let r;
        try { r = JSON.parse(localStorage.getItem(key)); } catch {}
        if (r && r.date > cutoff && r.key === key.slice(receiptPrefix.length) && Object.hasOwn(names, r.board)
            && Number.isInteger(r.alias) && r.alias >= 0 && r.alias < 256 && Number.isSafeInteger(r.score)) {
          receipts.set(r.key, r);
        } else localStorage.removeItem(key);
      }
    } catch { temporary = true; }
  }
  function remember(r) {
    receipts.set(r.key, r);
    try { localStorage.setItem(receiptPrefix + r.key, JSON.stringify(r)); }
    catch { temporary = true; }
  }
  function showRows() {
    publicRows.replaceChildren();
    if (!loaded || !loaded.length) {
      publicRows.textContent = t(loaded === undefined ? 'wait' : loaded === null ? 'failed' : 'empty');
      if (loaded === null) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = t('retry');
        retry.onclick = refresh;
        publicRows.append(' ', retry);
      }
      return;
    }
    const ol = document.createElement('ol');
    for (const row of loaded) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = aliasName(row.alias);
      const score = document.createElement('strong');
      score.textContent = format(active, row.score);
      li.append(name, score);
      ol.append(li);
    }
    publicRows.append(ol);
  }
  function showMine() {
    const ul = mine.querySelector('ul');
    ul.replaceChildren();
    for (const r of receipts.values()) {
      if (r.board !== active) continue;
      const li = document.createElement('li');
      const label = aliasName(r.alias) + ' · ' + format(active, r.score);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = t('remove');
      button.setAttribute('aria-label', t('remove') + ' · ' + label);
      button.disabled = busy;
      button.onclick = () => remove(r);
      li.append(label, ' ', button);
      ul.append(li);
    }
    mine.hidden = !ul.children.length;
  }
  function render() {
    if (!active) return;
    const run = results.get(active);
    find('h2').textContent = names[active][lang()] + ' · ' + t('board');
    find('.ranking-close').textContent = t('close');
    find('.ranking-rule').textContent = hints[active][lang()];
    find('.ranking-top').textContent = t('top');
    find('.ranking-private').textContent = t('private');
    find('.ranking-private').href = '/datenschutz#bestenlisten' + ['', '-en', '-zh'][lang()];
    mine.querySelector('h3').textContent = t('mine');
    form.hidden = !run;
    if (run) {
      find('.ranking-score').textContent = t('yours') + ' · ' + format(active, run.score);
      find('legend').textContent = t('choose');
      first.setAttribute('aria-label', t('first'));
      last.setAttribute('aria-label', t('last'));
      first.value = String(run.alias >> 4);
      last.value = String(run.alias % 16);
      first.disabled = last.disabled = busy || !!run.key;
      find('.ranking-submit').textContent = t('share');
      find('.ranking-submit').disabled = busy;
      find('.ranking-consent').textContent = t('consent');
    }
    status.textContent = [busy ? t('busy') : notice ? t(notice) : '', temporary ? t('temp') : ''].filter(Boolean).join(' ');
    showRows();
    showMine();
  }
  const endpoint = board => '/api/bestenliste?board=' + encodeURIComponent(board);
  async function refresh() {
    const v = ++version;
    loaded = undefined;
    showRows();
    let rows;
    try {
      const res = await fetch(endpoint(active), { credentials: 'omit', cache: 'no-store' });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!Array.isArray(data.rows)) throw Error();
      rows = data.rows;
    } catch { rows = null; }
    if (v === version) { loaded = rows; showRows(); }
  }
  function open(board) {
    if (!Object.hasOwn(names, board) || busy) return;
    active = board;
    notice = null;
    loaded = undefined;
    readReceipts();
    render();
    dialog.showModal();
    refresh();
  }
  function aliasChange() {
    if (results.has(active)) results.get(active).alias = 16 * Number(first.value) + Number(last.value);
  }
  first.onchange = last.onchange = aliasChange;
  async function write(method, board, data) {
    const res = await fetch(endpoint(board), {
      method, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    if (!res.ok) throw Object.assign(Error(), { status: res.status });
    const result = await res.json();
    if (result.status !== (method === 'POST' ? 'saved' : 'removed')) throw Error();
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const board = active;
    const run = results.get(board);
    if (!run || busy) return;
    busy = true;
    try {
      run.key ||= crypto.randomUUID();
      // Keep the deletion key even if the server saved the score and its reply was lost.
      if (!receipts.has(run.key)) remember({ key: run.key, alias: run.alias, score: run.score, board, date: Date.now() });
      render();
      await write('POST', board, { key: run.key, alias: run.alias, score: run.score, consent: true });
      if (results.get(board) === run) results.delete(board);
      notice = 'saved';
    } catch (e) { notice = e.status === 429 ? 'limit' : 'error'; }
    finally { busy = false; triggers(); render(); if (dialog.open) status.focus(); refresh(); }
  });
  async function remove(r) {
    if (busy) return;
    busy = true;
    render();
    try {
      await write('DELETE', r.board, { key: r.key });
      receipts.delete(r.key);
      const run = results.get(r.board);
      if (run?.key === r.key) delete run.key;
      try { localStorage.removeItem(receiptPrefix + r.key); } catch {}
      notice = 'removed';
    } catch { notice = 'error'; }
    finally { busy = false; render(); if (dialog.open) status.focus(); refresh(); }
  }
  find('.ranking-close').onclick = () => dialog.close();
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-ranking]');
    if (trigger) open(trigger.dataset.ranking);
  });
  new MutationObserver(() => {
    const current = lang();
    if (current === previousLanguage) return;
    previousLanguage = current;
    triggers();
    if (dialog.open) render();
  }).observe(document.documentElement, { attributeFilter: ['lang'] });
  triggers();
  window.TTKLeaderboard = Object.freeze({
    finish(board, score) {
      if (!Object.hasOwn(names, board) || !Number.isSafeInteger(score) || score <= 0) return;
      results.set(board, { score, alias: Math.floor(Math.random() * 256) });
      triggers();
      if (dialog.open && active === board) render();
    },
    open
  });
})();
