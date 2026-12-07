'use strict';

(() => {
  const i18n = {
    de: {
      preview: 'Music Lounge', intro: 'Ein Track, fünf Sprachen und ein internationaler Gesangsmix.',
      listen: 'Musikplayer öffnen', home: '← Zur Startseite', privacy: 'Datenschutz',
      detail: '6 Titel · ca. 20:43 · MP3 256 kbit/s', notice: 'Sechs Fassungen · International Collection.',
      now: 'Aktueller Titel', prev: '← Zurück', next: 'Weiter →',
      auto: 'Nächsten Titel automatisch spielen', playlist: 'Alle Fassungen',
      error: 'Die Audiodatei konnte nicht geladen werden.', tap: 'Tippe auf Wiedergabe, um zu starten.', ended: 'Wiedergabe beendet.'
    },
    en: {
      preview: 'Music Lounge', intro: 'One track, five languages and an international vocal mix.',
      listen: 'Open music player', home: '← Back to homepage', privacy: 'Privacy',
      detail: '6 tracks · approx. 20:43 · MP3 256 kbps', notice: 'Six versions · International Collection.',
      now: 'Now playing', prev: '← Previous', next: 'Next →',
      auto: 'Automatically play the next track', playlist: 'All versions',
      error: 'The audio file could not be loaded.', tap: 'Tap play to start.', ended: 'Playback finished.'
    },
    zh: {
      preview: '音乐空间', intro: '一首歌曲，五种语言，以及国际混合人声版本。',
      listen: '打开音乐播放器', home: '← 返回首页', privacy: '隐私说明',
      detail: '6 首 · 约 20:43 · MP3 256 kbps', notice: '六个版本 · 国际合集。',
      now: '当前曲目', prev: '← 上一首', next: '下一首 →',
      auto: '自动播放下一首', playlist: '所有版本',
      error: '无法加载音频文件。', tap: '点击播放按钮开始。', ended: '播放结束。'
    }
  };

  const tracks = [
    {file: 'restlicht-nachglut.mp3', title: 'Restlicht (Nachglut)', duration: '2:44', de: 'Deutsch', en: 'German', zh: '德语'},
    {file: 'restlicht-ultima-luz.mp3', title: 'Restlicht (Última Luz)', duration: '2:44', de: 'Spanisch', en: 'Spanish', zh: '西班牙语'},
    {file: 'restlicht-yuhui.mp3', title: 'Restlicht (余晖 – Yúhuī)', duration: '2:44', de: 'Mandarin', en: 'Mandarin', zh: '普通话'},
    {file: 'restlicht-derniere-lueur.mp3', title: 'Restlicht (Dernière Lueur)', duration: '2:44', de: 'Französisch', en: 'French', zh: '法语'},
    {file: 'restlicht-posledniy-svet.mp3', title: 'Restlicht (Последний свет)', duration: '2:44', de: 'Russisch', en: 'Russian', zh: '俄语'},
    {file: 'restlicht-one-light-extended-mix.mp3', backgroundFile: 'restlicht-one-light-background.mp3', title: 'Restlicht (One Light – Extended Mix)', duration: '7:00', de: 'International', en: 'International', zh: '国际混音'}
  ];

  tracks.forEach(Object.freeze);
  Object.values(i18n).forEach(Object.freeze);
  window.TTKMusicCatalog = Object.freeze({tracks: Object.freeze(tracks), i18n: Object.freeze(i18n)});
})();
