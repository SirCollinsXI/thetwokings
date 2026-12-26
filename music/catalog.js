'use strict';

(() => {
  const i18n = {
    de: {
      single:'Single', archive:'Archiv', home:'Zur Startseite', now:'Aktueller Titel', playlist:'Fassungen',
      prev:'Vorheriger Titel', next:'Nächster Titel', auto:'Automatisch weiter', play:'Abspielen', pause:'Pause', seek:'Position', volume:'Lautstärke',
      detail:'3 Fassungen · 13:30', older:'6 Fassungen · 20:42', intro:'Sechs Stimmen. Fünf Sprachen.',
      collection:'Fünf Sprachfassungen und der Extended Mix',
      notice:'Gesang mit KI erzeugt', back:'Zurück', error:'Audio konnte nicht geladen werden. Bitte erneut versuchen.',
      noVolume:'Lautstärkeregelung nicht verfügbar. Wiedergabe gestoppt.',
      tap:'Tippe auf Wiedergabe, um zu starten.', ended:'Wiedergabe beendet.', lounge:'Musik', offline:'Hörprobe'
    },
    en: {
      single:'Single', archive:'Archive', home:'Home', now:'Now playing', playlist:'Versions',
      prev:'Previous track', next:'Next track', auto:'Play next automatically', play:'Play', pause:'Pause', seek:'Position', volume:'Volume',
      detail:'3 versions · 13:30', older:'6 versions · 20:42', intro:'Six voices. Five languages.',
      collection:'The first five language versions and the Extended Mix',
      notice:'AI-generated vocals', back:'Back', error:'Could not load audio. Please try again.',
      noVolume:'Volume control unavailable. Playback stopped.',
      tap:'Tap play to start.', ended:'Playback finished.', lounge:'Music', offline:'Preview'
    },
    zh: {
      single:'单曲', archive:'档案', home:'返回首页', now:'正在播放', playlist:'版本',
      prev:'上一首', next:'下一首', auto:'自动播放下一首', play:'播放', pause:'暂停', seek:'播放进度', volume:'音量',
      detail:'3 个版本 · 13:30', older:'6 个版本 · 20:42', intro:'六个声音，五种语言',
      collection:'最初的五种语言版本和加长混音版',
      notice:'人声由人工智能生成', back:'返回', error:'无法加载音频，请重试。',
      noVolume:'无法调节音量，已停止播放。',
      tap:'点击播放按钮开始。', ended:'播放结束。', lounge:'音乐', offline:'试听'
    }
  };

  const tracks = [
    {file:'restlicht-radio-edit.mp3', title:'Restlicht (Radio Edit)', duration:'3:15', de:'Fünf Sprachen', en:'Five languages', zh:'五种语言'},
    {file:'restlicht-club-mix.mp3', homepage:true, title:'Restlicht (Club Mix)', duration:'7:00', de:'Lange Fassung', en:'Full length', zh:'完整版'},
    {file:'restlicht-instrumental.mp3', title:'Restlicht (Instrumental)', duration:'3:15', de:'Ohne Gesang', en:'No vocals', zh:'纯音乐'},
    {archive: true, file: 'restlicht-nachglut.mp3', title: 'Restlicht (Nachglut)', duration: '2:44', de: 'Deutsch', en: 'German', zh: '德语'},
    {archive: true, file: 'restlicht-ultima-luz.mp3', title: 'Restlicht (Última Luz)', duration: '2:44', de: 'Spanisch', en: 'Spanish', zh: '西班牙语'},
    {archive: true, file: 'restlicht-yuhui.mp3', title: 'Restlicht (余晖 – Yúhuī)', duration: '2:44', de: 'Mandarin', en: 'Mandarin', zh: '普通话'},
    {archive: true, file: 'restlicht-derniere-lueur.mp3', title: 'Restlicht (Dernière Lueur)', duration: '2:44', de: 'Französisch', en: 'French', zh: '法语'},
    {archive: true, file: 'restlicht-posledniy-svet.mp3', title: 'Restlicht (Последний свет)', duration: '2:44', de: 'Russisch', en: 'Russian', zh: '俄语'},
    {archive: true, file: 'restlicht-one-light-extended-mix.mp3', title: 'Restlicht (One Light – Extended Mix)', duration: '7:00', de: 'International', en: 'International', zh: '国际混音'}
  ];

  tracks.forEach(Object.freeze);
  Object.values(i18n).forEach(Object.freeze);
  window.TTKMusicCatalog = Object.freeze({tracks: Object.freeze(tracks), i18n: Object.freeze(i18n)});
})();
