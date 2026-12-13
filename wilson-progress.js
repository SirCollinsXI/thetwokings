'use strict';

(() => {
  const profile = WilsonProfile;
  const copy = {
    de: {
      labTitle: 'Spritzguss-Lernlabor', labPhase: 'Aktueller Abschnitt', labParts: 'Erkundete Pflichtbauteile', labTerms: 'Bearbeitete Fachwortaufgaben', labOpen: 'Zur Spritzgussmission', labNew: 'Noch nicht begonnen',
      labPhases: ['Einstieg','Erkunden','Materialweg','Zyklus ordnen','Zyklus beobachten','Fachwörter','Abschlussfragen','Abgeschlossen'],
      back: '← Trainingsecke', backup: 'Lernstand sichern', profile: 'Profil auf diesem Gerät',
      local: 'Profil und Lernstand liegen in diesem Browser.', create: 'Lokales Profil anlegen',
      edit: 'Profil bearbeiten', nickname: 'Nickname', avatar: 'Avatar',
      adoptNote: 'Dieses Profil übernimmt den Lernstand dieses Browsers.',
      adopt: 'Diesen Lernstand übernehmen', save: 'Änderungen speichern', cancel: 'Abbrechen',
      remove: 'Nickname und Avatar entfernen', saved: 'Profil gespeichert.', removed: 'Nickname und Avatar entfernt.',
      invalid: 'Gib einen Nickname mit bis zu 32 Zeichen ein.', failure: 'Der Browser konnte die Änderung nicht speichern.',
      unreadable: 'Der Lernstand konnte gerade nicht gelesen werden.',
      continue: 'Bildtraining fortsetzen', choose: 'Lernmodus wählen',
      picture: 'Bild-Eingabetraining', cards: 'Verschiedene geübte Bildkarten', attempts: 'Abgeschlossene Aufgaben',
      first: 'Im ersten Versuch richtig', due: 'Zur Wiederholung fällig', other: 'Weitere Lernmodi',
      days: 'Simple und Pro · Lerntage', kids: 'Kindermodus · abgeschlossene Runden',
      activityTitle: 'Dein Lernverlauf', activityScope: 'Bearbeitete Aufgaben in Simple und Pro, einschließlich übersprungener Aufgaben.',
      activityWeek: 'Letzte 7 Tage', activityMonth: 'Dieser Monat', activityYear: 'Dieses Jahr',
      activityValues: 'Werte als Tabelle', activityBucket: 'Zeitraum', activityExercises: 'Aufgaben',
      activityEmpty: 'Für diesen Zeitraum sind noch keine Aufgaben gespeichert.',
      activityError: 'Die Tageswerte lassen sich gerade nicht lesen.',
      breakdownTitle: 'Wobei du geübt hast', categoryTitle: 'Nach Kategorie', directionTitle: 'Nach Sprachrichtung',
      breakdownScope: 'Detaillierte Werte werden seit dem 13. Dezember 2026 aus einzelnen Antworten gebildet. Frühere Tageswerte bleiben oben im Verlauf erhalten.',
      breakdownEmpty: 'Für diesen Zeitraum sind noch keine einzelnen Antworten gespeichert.',
      breakdownMetric: (total, accuracy) => total + (total === '1' ? ' Aufgabe' : ' Aufgaben') + ' · ' + accuracy + ' selbstständig richtig',
      categories: { family: 'Familie', food: 'Essen & Trinken', home: 'Zuhause', travel: 'Unterwegs', health: 'Gesundheit', work: 'Arbeit', clothes: 'Kleidung', help: 'Hilfe', numbers: 'Zahlen', phrases: 'Sätze', nature: 'Tiere & Natur', grammar: 'Grammatik' },
      languages: { de: 'Deutsch', en: 'Englisch', zh: 'Mandarin' },
      activitySummary: (total, days) => total + (total === '1' ? ' Aufgabe' : ' Aufgaben') + ' · ' + days + (days === '1' ? ' Lerntag' : ' Lerntage'),
      avatars: { octopus: 'Oktopus', crown: 'Krone', owl: 'Eule', panda: 'Panda', fox: 'Fuchs' }
    },
    en: {
      labTitle: 'Injection moulding lab', labPhase: 'Current section', labParts: 'Required parts explored', labTerms: 'Vocabulary tasks completed', labOpen: 'Open the moulding mission', labNew: 'Not started',
      labPhases: ['Introduction','Explore','Material path','Order the cycle','Watch the cycle','Technical terms','Final questions','Completed'],
      back: '← Learning corner', backup: 'Back up progress', profile: 'Profile on this device',
      local: 'Your profile and progress are saved in this browser.', create: 'Create a local profile',
      edit: 'Edit profile', nickname: 'Nickname', avatar: 'Avatar',
      adoptNote: 'This profile will use the existing progress in this browser.',
      adopt: 'Use this learning progress', save: 'Save changes', cancel: 'Cancel',
      remove: 'Remove nickname and avatar', saved: 'Profile saved.', removed: 'Nickname and avatar removed.',
      invalid: 'Enter a nickname of up to 32 characters.', failure: 'The browser could not save your changes.',
      unreadable: 'Your progress could not be read right now.',
      continue: 'Continue picture practice', choose: 'Choose a learning mode',
      picture: 'Picture typing practice', cards: 'Different picture cards practised', attempts: 'Completed exercises',
      first: 'Correct on the first try', due: 'Due for review', other: 'Other learning modes',
      days: 'Simple and Pro · learning days', kids: 'Kids’ mode · completed rounds',
      activityTitle: 'Your practice history', activityScope: 'Exercises in Simple and Pro, including skipped exercises.',
      activityWeek: 'Last 7 days', activityMonth: 'This month', activityYear: 'This year',
      activityValues: 'View data table', activityBucket: 'Period', activityExercises: 'Exercises',
      activityEmpty: 'There are no recorded exercises in this period yet.',
      activityError: 'Your daily practice data could not be read.',
      breakdownTitle: 'What you practised', categoryTitle: 'By category', directionTitle: 'By language direction',
      breakdownScope: 'Detailed values are built from individual answers recorded since 13 December 2026. Earlier daily totals remain in the history above.',
      breakdownEmpty: 'There are no individual answers recorded for this period yet.',
      breakdownMetric: (total, accuracy) => total + (total === '1' ? ' exercise' : ' exercises') + ' · ' + accuracy + ' independently correct',
      categories: { family: 'Family', food: 'Food & drink', home: 'At home', travel: 'Travel', health: 'Health', work: 'Work', clothes: 'Clothes', help: 'Help', numbers: 'Numbers', phrases: 'Phrases', nature: 'Animals & nature', grammar: 'Grammar' },
      languages: { de: 'German', en: 'English', zh: 'Mandarin' },
      activitySummary: (total, days) => total + (total === '1' ? ' exercise' : ' exercises') + ' · ' + days + (days === '1' ? ' practice day' : ' practice days'),
      avatars: { octopus: 'Octopus', crown: 'Crown', owl: 'Owl', panda: 'Panda', fox: 'Fox' }
    },
    zh: {
      labTitle: '注塑学习实验室', labPhase: '当前环节', labParts: '已探索的必学部件', labTerms: '已完成的术语题', labOpen: '进入注塑任务', labNew: '尚未开始',
      labPhases: ['入门','探索设备','材料路径','排列周期步骤','观察成型周期','专业术语','结业问题','已完成'],
      back: '← 学习角', backup: '备份学习进度', profile: '此设备上的学习档案',
      local: '档案和学习进度保存在当前浏览器中。', create: '创建本地学习档案',
      edit: '编辑学习档案', nickname: '昵称', avatar: '头像',
      adoptNote: '此档案会沿用当前浏览器中的学习进度。',
      adopt: '使用此学习进度', save: '保存修改', cancel: '取消',
      remove: '移除昵称和头像', saved: '学习档案已保存。', removed: '昵称和头像已移除。',
      invalid: '请输入最多 32 个字符的昵称。', failure: '浏览器无法保存此次修改。',
      unreadable: '暂时无法读取学习进度。',
      continue: '继续看图练习', choose: '选择学习方式',
      picture: '看图输入练习', cards: '已练习的不同图片卡', attempts: '已完成的练习',
      first: '首次正确率', due: '待复习', other: '其他学习方式',
      days: '轻松学习和进阶学习 · 学习日', kids: '儿童模式 · 已完成的轮数',
      activityTitle: '学习记录', activityScope: '轻松学习和进阶学习的练习题数，含跳过的题目。',
      activityWeek: '近7天', activityMonth: '本月', activityYear: '今年',
      activityValues: '查看数据表', activityBucket: '时段', activityExercises: '练习题数',
      activityEmpty: '这段时间还没有练习记录。', activityError: '暂时无法读取每日练习记录。',
      breakdownTitle: '练习内容', categoryTitle: '按类别', directionTitle: '按语言方向',
      breakdownScope: '从2026年12月13日起，详细数据按每次答题记录。以前的每日总数仍保留在上方学习记录中。',
      breakdownEmpty: '这段时间还没有单次答题记录。',
      breakdownMetric: (total, accuracy) => '练习 ' + total + ' 题 · 独立答对 ' + accuracy,
      categories: { family: '家庭', food: '饮食', home: '居家', travel: '出行', health: '健康', work: '工作', clothes: '服装', help: '求助', numbers: '数字', phrases: '句子', nature: '动物与自然', grammar: '语法' },
      languages: { de: '德语', en: '英语', zh: '中文' },
      activitySummary: (total, days) => '练习 ' + total + ' 题 · 学习 ' + days + ' 天',
      avatars: { octopus: '章鱼', crown: '王冠', owl: '猫头鹰', panda: '熊猫', fox: '狐狸' }
    }
  };
  const locale = profile.language(new URLSearchParams(location.search).get('lang'));
  const shared = profile.labels[locale];
  const text = { ...copy[locale], title: shared.title };
  const $ = id => document.getElementById(id);
  const form = $('profile-form');
  const edit = $('profile-edit');
  const status = $('profile-status');
  const nickname = $('nickname');
  const avatar = $('avatar');
  const training = $('continue-training');
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const intl = locale === 'zh' ? 'zh-Hans' : locale;
  const integer = new Intl.NumberFormat(intl);
  const percent = new Intl.NumberFormat(intl, { style: 'percent' });
  const activityButtons = document.querySelectorAll('[data-activity-range]');
  const dayLabel = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short', year: 'numeric' });
  const monthLabel = new Intl.DateTimeFormat(intl, { month: 'long', year: 'numeric' });
  const monthTick = new Intl.DateTimeFormat(intl, { month: 'short' });
  let activityRange = 'week';
  let current;

  document.documentElement.lang = intl;
  document.title = text.title + ' · Wilson · TheTwoKings';
  for (const node of document.querySelectorAll('[data-copy]')) node.textContent = text[node.dataset.copy];
  for (const [id, page] of [['corner-link', 'wilson'], ['choose-training', 'wilson'],
    ['backup-link', 'wilson-backup'], ['continue-training', 'wilson-input']]) {
    $(id).href = profile.localized(page, locale);
  }
  for (const [value, icon] of Object.entries(profile.avatars)) {
    const label = icon + ' ' + text.avatars[value];
    avatar.add(new Option(label, value));
  }

  function readProfile() {
    try { current = profile.read(); }
    catch { current = null; status.textContent = text.failure; }
  }
  function paintProfile() {
    $('learner').hidden = !current;
    $('learner-avatar').textContent = current ? profile.avatars[current.avatar] : '';
    $('learner-name').textContent = current?.nickname || '';
    training.textContent = current ? shared.continueAs(current.nickname) : text.continue;
    edit.textContent = current ? text.edit : text.create;
  }
  function closeForm() {
    form.hidden = true;
    edit.hidden = false;
    edit.focus();
  }
  function activityDayKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function validDailyCounts(days) {
    return days && typeof days === 'object' && !Array.isArray(days)
      && Object.entries(days).every(([day, value]) => {
        if (!count(value) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
        const parsed = new Date(day + 'T12:00:00Z');
        return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
      });
  }

  function validEvents(events) {
    if (events === undefined) return [];
    const modes = ['translate', 'picture', 'hearing', 'recall', 'typing', 'articles', 'plural', 'singular', 'pronouns', 'mixed'];
    const results = ['correct', 'wrong', 'skipped', 'assisted'];
    return Array.isArray(events) && events.length <= 5000 && events.every(event => event
      && Number.isFinite(event.at) && event.at >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(event.day)
      && typeof event.word === 'string' && typeof event.category === 'string'
      && ['de', 'en', 'zh'].includes(event.source) && ['de', 'en', 'zh'].includes(event.target)
      && event.source !== event.target && modes.includes(event.mode) && results.includes(event.result)
      && Number.isFinite(event.ms) && event.ms >= 0 && event.ms <= 86400000) ? events : null;
  }

  function paintBreakdown(list, entries, label) {
    list.replaceChildren();
    const highest = Math.max(...entries.map(entry => entry.total));
    for (const entry of entries) {
      const row = document.createElement('div');
      row.className = 'breakdown-row';
      const head = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = label(entry.key);
      const metric = document.createElement('span');
      metric.textContent = text.breakdownMetric(integer.format(entry.total), percent.format(entry.correct / entry.total));
      head.append(strong, metric);
      const bar = document.createElement('progress');
      bar.max = highest;
      bar.value = entry.total;
      bar.setAttribute('aria-label', strong.textContent + ' · ' + metric.textContent);
      row.append(head, bar);
      list.append(row);
    }
  }

  function paintBreakdowns(events, start, end) {
    const startKey = activityDayKey(start), endKey = activityDayKey(end);
    const filtered = events.filter(event => event.day >= startKey && event.day <= endKey);
    $('activity-breakdown-empty').hidden = filtered.length > 0;
    $('activity-breakdowns').hidden = filtered.length === 0;
    if (!filtered.length) return;
    const aggregate = key => [...filtered.reduce((map, event) => {
      const value = key(event), entry = map.get(value) || { key: value, total: 0, correct: 0 };
      entry.total++; entry.correct += event.result === 'correct' ? 1 : 0;
      return map.set(value, entry);
    }, new Map()).values()].sort((a, b) => b.total - a.total || a.key.localeCompare(b.key));
    paintBreakdown($('category-breakdown'), aggregate(event => event.category), key => text.categories[key] || key);
    paintBreakdown($('direction-breakdown'), aggregate(event => event.source + '-' + event.target), key => {
      const [source, target] = key.split('-');
      return text.languages[source] + ' → ' + text.languages[target];
    });
  }

  function paintActivity(days, events) {
    const end = new Date();
    end.setHours(12, 0, 0, 0);
    const start = new Date(end);
    if (activityRange === 'week') start.setDate(start.getDate() - 6);
    if (activityRange === 'month') start.setDate(1);
    if (activityRange === 'year') start.setMonth(0, 1);
    $('activity-period').textContent = dayLabel.formatRange(start, end);
    for (const button of activityButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.activityRange === activityRange));
    }

    const chart = $('activity-chart');
    const table = $('activity-table-body');
    const monthly = activityRange === 'year';
    const buckets = [];
    let total = 0;
    let activeDays = 0;
    // The trainer stores calendar dates in local time. Step through days, including DST changes.
    if (days) {
      for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
        const value = days[activityDayKey(day)] ?? 0;
        if (!monthly || day.getDate() === 1) buckets.push({ date: new Date(day), value: 0 });
        buckets[buckets.length - 1].value += value;
        total += value;
        if (value > 0) activeDays++;
      }
    }
    const readable = days && count(total);
    const showData = readable && total > 0;
    $('activity-summary').textContent = readable ? text.activitySummary(integer.format(total), integer.format(activeDays)) : '—';
    $('activity-empty').textContent = readable ? text.activityEmpty : text.activityError;
    $('activity-empty').hidden = Boolean(showData);
    chart.hidden = !showData;
    $('activity-details').hidden = !showData;
    chart.replaceChildren();
    table.replaceChildren();
    if (events) paintBreakdowns(events, start, end);
    else {
      $('activity-breakdowns').hidden = true;
      $('activity-breakdown-empty').hidden = false;
    }
    if (!showData) return;

    const highest = Math.max(...buckets.map(bucket => bucket.value));
    const tickIndices = new Set([0, Math.floor((buckets.length - 1) / 2), buckets.length - 1]);
    buckets.forEach(({ date, value }, index) => {
      const label = (monthly ? monthLabel : dayLabel).format(date);
      const formatted = integer.format(value);
      const column = document.createElement('span');
      column.className = 'activity-column';
      column.title = label + ' · ' + formatted;
      const bar = document.createElement('span');
      bar.className = 'activity-bar';
      bar.style.setProperty('--bar-height', (value / highest * 100) + '%');
      const tick = document.createElement('span');
      tick.className = 'activity-tick';
      if (tickIndices.has(index)) tick.textContent = monthly ? monthTick.format(date) : integer.format(date.getDate());
      column.append(bar, tick);
      chart.append(column);

      const row = table.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = label;
      row.append(heading);
      row.insertCell().textContent = formatted;
    });
  }

  for (const button of activityButtons) {
    button.addEventListener('click', () => {
      activityRange = button.dataset.activityRange;
      paintStats();
    });
  }

  function paintLab() {
    const model = window.MissionModel;
    try {
      const raw = WilsonStorage.getItem(model.STORAGE_KEY);
      const data = raw === null ? null : JSON.parse(raw);
      if (raw !== null && data?.version !== 1) throw new Error('Invalid lab progress');
      const lab = model.restore(data);
      $('lab-phase').textContent = data ? text.labPhases[model.PHASES.indexOf(lab.phase)] : text.labNew;
      $('lab-parts').textContent = integer.format(lab.explored.length) + ' / ' + integer.format(model.REQUIRED.length);
      $('lab-terms').textContent = integer.format(lab.wordResults.length) + ' / ' + integer.format(lab.wordAttempts.length);
    } catch {
      $('lab-phase').textContent = text.unreadable;
      $('lab-parts').textContent = $('lab-terms').textContent = '—';
    }
  }
  $('lab-open').href = '/wilson-lernlabor/?lang=' + locale;
  function paintStats() {
    const put = (id, value) => { $('stat-' + id).textContent = count(value) ? integer.format(value) : '—'; };
    try {
      const state = WilsonStorage.snapshot();
      const pictures = state.pictures;
      const items = pictures?.items || {};
      const words = typeof WILSON_VOCABULARY === 'object' ? WILSON_VOCABULARY.inputWords : null;
      const now = Date.now();
      put('cards', words?.filter(word => items[word.id]?.seen > 0).length);
      put('due', words?.filter(word => items[word.id] && items[word.id].due <= now).length);
      const tested = pictures?.tested ?? 0;
      const correct = pictures?.firstCorrect ?? 0;
      put('attempts', tested);
      $('stat-first').textContent = count(tested) && tested > 0 && count(correct) && correct <= tested
        ? percent.format(correct / tested) : '—';
      const courseDays = state.course === undefined ? {} : state.course?.days;
      const days = validDailyCounts(courseDays) ? courseDays : null;
      const events = validEvents(state.course?.events);
      if (events === null) throw new Error('Invalid learning events');
      put('days', days ? Object.values(days).filter(value => value > 0).length : null);
      paintActivity(days, events);
      put('kids', state.kids?.rounds ?? 0);
      $('stats-status').textContent = words ? '' : text.unreadable;
    } catch {
      paintActivity(null, null);
      for (const value of document.querySelectorAll('.metrics dd[id^="stat-"]')) value.textContent = '—';
      $('stats-status').textContent = text.unreadable;
    }
  }

  edit.onclick = () => {
    readProfile();
    status.textContent = '';
    nickname.setCustomValidity('');
    nickname.value = current?.nickname || '';
    avatar.value = current?.avatar || 'octopus';
    $('adopt-note').hidden = Boolean(current);
    $('profile-save').textContent = current ? text.save : text.adopt;
    $('profile-remove').hidden = !current;
    edit.hidden = true;
    form.hidden = false;
    nickname.focus();
  };
  nickname.addEventListener('input', () => nickname.setCustomValidity(''));
  form.onsubmit = event => {
    event.preventDefault();
    const name = nickname.value.trim();
    if (!profile.validNickname(name)) {
      nickname.setCustomValidity(text.invalid);
      nickname.reportValidity();
      return;
    }
    try {
      current = profile.save(name, avatar.value);
      closeForm();
      paintProfile();
      status.textContent = text.saved;
    } catch { status.textContent = text.failure; }
  };
  $('profile-cancel').onclick = closeForm;
  $('profile-remove').onclick = () => {
    try {
      profile.remove();
      current = null;
      closeForm();
      paintProfile();
      status.textContent = text.removed;
    } catch { status.textContent = text.failure; }
  };
  function refresh() { readProfile(); paintProfile(); paintStats(); paintLab(); }
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', event => {
    const matches = key => event.key === null || WilsonStorage.matches(event.key, key);
    if (matches(window.MissionModel?.STORAGE_KEY)) { paintLab(); if (event.key !== null) return; }
    if (matches(profile.key)) { readProfile(); paintProfile(); }
    if (event.key === null || event.key.startsWith('ttk-wilson-')) paintStats();
  });
})();
