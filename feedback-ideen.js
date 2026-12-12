(() => {
  'use strict';

  const words = {
    fresh: ["Neuen Vorschlag ans Team schreiben", "Write a new suggestion for the team", "向团队写一条新建议"],
    jump: ["Idee ans Team schicken", "Send an idea to the team", "向团队提建议"],
    title: ["Mitgestalten", "Help shape the site", "一起改进网站"],
    intro: ["Was können wir hier verbessern? Schreib dem Team eine Idee.", "What could work better here? Tell the team your idea.", "你觉得哪里还可以改进？把你的想法告诉我们。"],
    editor: ["Idee schreiben", "Write an idea", "写下建议"],
    recipient: ["An", "To", "收件人"],
    category: ["Bereich", "Section", "版块"],
    startseite: ["Startseite", "Homepage", "首页"],
    spiele: ["Spiele", "Games", "游戏"],
    piratenjagd: ["Piratenjagd", "Pirate Hunt", "海盗狩猎"],
    wuestenbogen: ["Wüstenbogen", "Desert Bow", "沙漠射箭"],
    inselpfad: ["Dino-Kurier · Die Gezeitenpost", "Dino Courier · The Tide Post", "恐龙信使 · 潮汐邮局"],
    "das-wehr": ["Das Wehr · Dino-Insel", "The Weir · Dino Island", "大坝 · 恐龙岛"],
    comics: ["Comics", "Comics", "漫画"],
    lernen: ["Lernen", "Learning", "学习"],
    werkstatt: ["PC-Werkstatt", "PC workshop", "电脑工坊"],
    note: ["Dein Vorschlag (bis zu 600 Zeichen)", "Your suggestion (up to 600 characters)", "你的建议（最多 600 个字符）"],
    permission: ["Das Team darf meinen Vorschlag nach Prüfung hier ohne meinen Namen veröffentlichen.", "After review, the team may publish my suggestion here without my name.", "经审核后，团队可以在这里公开我的建议，不署我的名字。"],
    explain: ["Deine Idee geht direkt ans Team und bleibt ohne Freigabe privat. Bitte lass Namen, Kontaktdaten und Betriebsgeheimnisse weg.", "Your idea goes straight to the team. It stays private unless you allow publication. Leave out names, contact details and trade secrets.", "建议会直接发送给团队。未经你允许，不会公开。请勿填写姓名、联系方式或商业秘密。"],
    alternative: ["Per E-Mail senden", "Send by email", "通过邮件发送"],
    send: ["Idee online senden", "Send idea online", "在线提交建议"],
    sending: ["Deine Idee wird gesendet …", "Sending your idea …", "正在发送建议……"],
    received: ["Deine Idee ist beim Team und bleibt privat. Vorgangsnummer", "The team received your private idea. Reference", "团队已收到你的私人建议。编号"],
    receivedReview: ["Deine Idee ist beim Team. Du hast die Veröffentlichung nach Prüfung erlaubt. Vorgangsnummer", "The team received your idea. You allowed publication after review. Reference", "团队已收到你的建议。你已允许团队审核后公开。编号"],
    quota: ["Gerade gehen viele Ideen ein. Bitte versuche es später erneut. Dein Text bleibt im Formular.", "Many ideas have come in. Try again later. Your text stays in the form.", "收到的建议较多，请稍后再试。文字会保留在表单中。"],
    unavailable: ["Es gibt noch keine Sendebestätigung. Versuche es erneut oder nutze die E-Mail-Option. Dein Text bleibt im Formular.", "Delivery has not been confirmed. Try again or use the email option. Your text stays in the form.", "尚未确认送达。请重试或使用邮件选项。文字会保留在表单中。"],
    compose: ["Im E-Mail-Programm öffnen", "Open in email app", "在邮件应用中打开"],
    copy: ["Für Webmail kopieren", "Copy for webmail", "复制到网页邮箱"],
    manual: ["E-Mail-Text zum Kopieren", "Email text to copy", "可复制的邮件内容"],
    privacy: ["Datenschutz für Entwicklungsideen", "Privacy for suggestions", "建议反馈的隐私说明"],
    wall: ["Öffentliche Ideenwand", "Public ideas board", "公开建议墙"],
    empty: ["Bisher wurde hier noch keine Gastidee veröffentlicht.", "No visitor suggestions have been published here yet.", "这里暂时还没有已公开的访客建议。"],
    team: ["Vom Team", "From the team", "团队动态"],
    change: ["Sams Piratenszene füllt jetzt seine Comic-Kachel.", "Sam’s pirate scene now fills his comic tile.", "现在，Sam 的漫画卡片完整铺开了海盗场景。"],
    invalid: ["Schreib bitte einen Vorschlag mit 1 bis 600 Zeichen.", "Please write a suggestion between 1 and 600 characters long.", "请写下 1 到 600 个字符的建议。"],
    private: ["Nur für das Team.", "For the team only.", "仅供团队阅读。"],
    public: ["Mein Vorschlag darf nach Prüfung ohne meinen Namen veröffentlicht werden.", "After review, my suggestion may be published without my name.", "经审核后，可以不署我的名字公开这条建议。"],
    subject: ["TheTwoKings – Vorschlag", "TheTwoKings – Suggestion", "TheTwoKings – 网站建议"],
    subjectLabel: ["Betreff", "Subject", "主题"],
    scope: ["Veröffentlichung", "Publication", "是否公开"],
    launched: ["Sende den Entwurf in deinem E-Mail-Programm. Falls es sich nicht öffnet, nutze „Für Webmail kopieren“.", "Send the draft in your email app. If it does not open, use “Copy for webmail”.", "请在邮件应用中发送草稿。如果没有打开应用，请选择“复制到网页邮箱”。"],
    copied: ["Entwurf mit Empfänger kopiert. Füge ihn in deine E-Mail ein.", "Draft and recipient copied. Paste them into your email.", "已复制草稿和收件人。请粘贴到你的邮箱中。"],
    select: ["Der Entwurf ist zum manuellen Kopieren markiert.", "The draft is selected so you can copy it manually.", "草稿已选中，可以手动复制。"],
  };
  const byId = id => document.getElementById(id);
  const editor = byId('feedback-editor');
  const form = byId('feedback-form');
  const category = byId('feedback-category');
  const note = byId('feedback-note');
  const permission = byId('feedback-permission');
  const status = byId('feedback-status');
  const manualBox = byId('feedback-manual-box');
  const manualText = byId('feedback-manual');
  const published = byId('feedback-published');
  const recipient = byId('feedback-recipient').textContent.trim();
  const games = ['piratenjagd', 'wuestenbogen', 'inselpfad', 'das-wehr'];
  const firstGeneralSection = category.querySelector('option[value="spiele"]').nextElementSibling;
  for (const game of games) {
    const option = new Option(words[game][0], game);
    option.dataset.feedbackWord = game;
    category.insertBefore(option, firstGeneralSection);
  }
  const categories = new Set([...category.options].map(option => option.value));
  const languages = ['de', 'en', 'zh'];
  const feedbackParams = new URLSearchParams(location.search);
  const stationContexts = {
    "wuestenbogen/ballonfaehre/": ['Ballonfähre', 'Balloon Ferry', '气球渡船'],
    "wuestenbogen/hinter-der-mauer/": ['Hinter der Mauer', 'Beyond the Wall', '高墙之后'],
    "wuestenbogen/tor-der-balliste/": ['Tor der Balliste', 'Ballista Gate', '弩炮之门'],
    'piratenjagd/deck-frei/': ['Deck frei!', 'Clear the deck!', '清空甲板！'],
    'wuestenbogen/dock/': ['Dosenkai', 'Tin Can Quay', '码头打罐头'],
    'inselpfad/reef/land': ['Außenriff · Landweg', 'Outer Reef · Land route', '外海礁群 · 陆路'],
    'inselpfad/reef/bridge': ['Außenriff · Schwimmbrücke', 'Outer Reef · Floating bridge', '外海礁群 · 浮桥']
  };
  const stationKey = ['section', 'station', 'route'].map(key => feedbackParams.get(key) || '').join('/');
  const station = feedbackParams.get('rule') === '1' && Object.hasOwn(stationContexts, stationKey)
    ? stationContexts[stationKey] : null;
  const originalLimit = note.maxLength;
  const stationLine = document.createElement('p');
  if (station) note.before(stationLine);
  function stationPrefix() {
    return station && category.value === feedbackParams.get('section') && location.hash === '#teamfeedback'
      ? '[' + station[0] + ' · v1]\n' : '';
  }
  function showStation() {
    if (!station) return;
    const prefix = stationPrefix();
    stationLine.hidden = !prefix;
    stationLine.textContent = station[Math.max(0, languages.indexOf(language()))] + ' · v1';
    note.maxLength = originalLimit - prefix.length;
    const label = form.querySelector('label[for="feedback-note"]');
    label.textContent = word('note').replace(String(originalLimit), String(note.maxLength));
  }
  let chosenCategory = false;
  let statusKey = '';
  let receipt = '';
  let pending = null;
  let sending = false;

  function language() {
    return document.documentElement.lang.split('-')[0];
  }

  function word(key) {
    const index = languages.indexOf(language());
    return words[key][index < 0 ? 0 : index];
  }

  function tell(key) {
    statusKey = key;
    status.textContent = key ? word(key) + (receipt && key.startsWith('received') ? ' · ' + receipt : '') : '';
  }

  function clearDraftCopy() {
    receipt = '';
    manualBox.hidden = true;
    manualText.value = '';
    note.setCustomValidity('');
    tell('');
  }

  function useCategory(value) {
    if (categories.has(value) && !chosenCategory && !note.value && !permission.checked) category.value = value;
  }

  function openFromLink() {
    if (location.hash === '#mitgestalten') editor.open = true;
  }

  function renderApproved() {
    const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: 'medium', timeZone: 'UTC' });
    const items = [];
    const approvals = globalThis.freigegebeneEntwicklungsideen;
    for (const idea of Array.isArray(approvals) ? approvals : []) {
      if (!idea || !categories.has(idea.category) || !/^\d{4}-\d{2}-\d{2}$/.test(idea.day)
          || !languages.every(lang => typeof idea.text?.[lang] === 'string' && idea.text[lang].trim())) continue;
      const day = new Date(idea.day + 'T00:00:00Z');
      if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== idea.day) continue;
      const item = document.createElement('li');
      const meta = document.createElement('span');
      meta.className = 'next';
      const time = document.createElement('time');
      time.dateTime = idea.day;
      time.textContent = dateFormat.format(day);
      meta.append(time, ' · ' + word(idea.category));
      const suggestion = document.createElement('p');
      suggestion.textContent = idea.text[language()] || idea.text.de;
      item.append(meta, suggestion);
      items.push(item);
    }
    published.replaceChildren(...items);
    published.hidden = !items.length;
    byId('feedback-empty').hidden = items.length > 0;
  }

  function translate() {
    for (const node of document.querySelectorAll('[data-feedback-word]')) node.textContent = word(node.dataset.feedbackWord);
    const lang = language();
    byId('feedback-privacy').hash = lang === 'de' ? 'entwicklungsideen' : 'entwicklungsideen-' + lang;
    if (manualBox.hidden) tell(statusKey);
    else clearDraftCopy();
    if (note.validity.customError) note.setCustomValidity(word('invalid'));
    renderApproved();
    showStation();
  }

  function suggestionText() {
    const suggestion = note.value.trim();
    if (!suggestion || note.value.length > note.maxLength) {
      note.setCustomValidity(word('invalid'));
      tell('invalid');
      note.reportValidity();
      return null;
    }
    return stationPrefix() + suggestion;
  }

  function makeDraft() {
    const suggestion = suggestionText();
    if (!suggestion) return null;
    const section = word(category.value);
    const subject = word('subject') + ' · ' + section;
    const body = [word('category') + ': ' + section, '', suggestion, '',
      word('scope') + ': ' + word(permission.checked ? 'public' : 'private')].join('\n').replace(/\r\n?|\n/g, '\r\n');
    return { subject, body };
  }

  form.noValidate = true;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const suggestion = suggestionText();
    if (!suggestion) return;
    const section = category.value;
    const allowPublication = location.hash !== '#teamfeedback' && permission.checked;
    sending = true;
    clearDraftCopy();
    const controls = [...form.querySelectorAll('button, select, input, #feedback-note')];
    controls.forEach(control => { control.disabled = true; });
    tell('sending');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      if (!pending || pending.suggestion !== suggestion || pending.section !== section || pending.allowPublication !== allowPublication) {
        pending = { requestId: crypto.randomUUID(), suggestion, section, allowPublication, language: language() };
      }
      const response = await fetch('/api/ideen', {
        method: 'POST', credentials: 'omit', signal: controller.signal,
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(pending)
      });
      if (response.status === 429) { tell('quota'); return; }
      if (response.status === 409) pending = null;
      if (response.status !== 202) throw new Error('Unconfirmed');
      const result = await response.json();
      if (result.status !== 'received' || result.receipt !== pending.requestId) throw new Error('Unconfirmed');
      receipt = result.receipt;
      pending = null;
      note.value = '';
      permission.checked = false;
      chosenCategory = false;
      tell(allowPublication ? 'receivedReview' : 'received');
    } catch {
      tell('unavailable');
    } finally {
      clearTimeout(timeout);
      controls.forEach(control => { control.disabled = false; });
      sending = false;
    }
  });

  byId('feedback-compose').addEventListener('click', () => {
    const draft = makeDraft();
    if (!draft) return;
    const link = document.createElement('a');
    link.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(draft.subject)
      + '&body=' + encodeURIComponent(draft.body.toWellFormed ? draft.body.toWellFormed() : draft.body);
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    tell('launched');
  });

  byId('feedback-copy').addEventListener('click', async () => {
    const draft = makeDraft();
    if (!draft) return;
    const text = word('recipient') + ': ' + recipient + '\n' + word('subjectLabel') + ': '
      + draft.subject + '\n\n' + draft.body;
    try {
      await navigator.clipboard.writeText(text);
      manualBox.hidden = true;
      manualText.value = '';
      tell('copied');
    } catch {
      manualBox.hidden = false;
      manualText.value = text;
      manualText.focus();
      manualText.select();
      tell('select');
    }
  });

  form.addEventListener('input', event => {
    if (event.target === category) chosenCategory = true;
    clearDraftCopy();
  });
  category.addEventListener('change', () => { chosenCategory = true; showStation(); });
  byId('trace-context').addEventListener('change', event => useCategory(event.target.value));
  for (const link of document.querySelectorAll('.feedback-jump')) {
    link.addEventListener('click', () => {
      editor.open = true;
      if (link.dataset.ideaContext) useCategory(link.dataset.ideaContext);
    });
  }
  window.addEventListener('hashchange', openFromLink);
  new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  translate();
  editor.hidden = false;
  useCategory(feedbackParams.get('section'));
  showStation();
  window.addEventListener('hashchange', showStation);
  openFromLink();
})();
