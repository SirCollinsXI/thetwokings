import {thumbnail, mountViewer} from './photo-viewer.js?v=1';

const photos = [
  {file:'feiertag/pulled-beef', text:[
    ['Fränkisches Pulled Beef', 'Die Kloßscheiben liegen am Rand der Soße. So bleibt oben noch ein Stück Kruste zum Knuspern.'],
    ['Franconian pulled beef', 'The slices just touch the gravy, leaving the tops crisp.'],
    ['法兰克尼亚手撕牛肉', '团子片只在边缘沾上一点肉汁，上面依然酥脆。']
  ]},
  {file:'feiertag/scheiben', text:[
    ['Klöße vom Vortag', 'Kalt lassen sich die Klöße gut in gleichmäßige Scheiben schneiden.'],
    ['Yesterday’s dumplings', 'When cold, the dumplings are easy to cut into even slices.'],
    ['前一天的土豆团子', '冷藏过的团子很容易切成厚薄均匀的片。']
  ]},
  {file:'feiertag/goldbraun', text:[
    ['Goldbraun im Butterschmalz', 'Hier und da schaut ein gerösteter Brotwürfel aus der Mitte.'],
    ['Golden in clarified butter', 'A toasted bread cube peeks out here and there.'],
    ['用澄清黄油煎至金黄', '几片团子的中心还露着烤过的面包丁。']
  ]},
  {file:'feiertag/pfanne', text:[
    ['Alles in einer Pfanne', 'Die Scheiben rücken zur Seite. Das gezupfte Rind und die Karotten kommen dazu.'],
    ['One pan does it all', 'The dumplings move to the edge to make room for the pulled beef and carrots.'],
    ['一口锅就够了', '把团子片推到锅边，放入撕好的牛肉和胡萝卜。']
  ]},
  {file:'feiertag/sosse', text:[
    ['Jetzt kommt die Soße', 'Die Scheiben warten schon auf dem Teller, während die Bratensoße mit dem Fleisch einkocht.'],
    ['Time for the gravy', 'The slices are on the plate while the gravy reduces around the beef.'],
    ['收浓肉汁', '团子片已经盛好，锅里的肉汁正裹着牛肉慢慢收浓。']
  ]},
  {file:'feiertag/teller', text:[
    ['Der zweite Weihnachtsfeiertag', 'Am ersten Tag gab’s ganze Klöße. Heute hat jede Scheibe zwei goldene Seiten.'],
    ['Boxing Day', 'Yesterday we served whole dumplings. Today every slice has two golden sides.'],
    ['圣诞节第二天', '昨天端上桌的是整颗团子，今天每一片都煎得两面金黄。']
  ]}
];

export function mountPanPhotos(panel, t) {
  const box = panel.querySelector('.pan-photos');
  const label = t(['Foto vergrößern','Enlarge photo','放大照片']);
  box.innerHTML = photos.map((photo, i) => {
    const title = t(photo.text)[0];
    return `<button type="button" class="album-photo" data-photo="${i}" aria-haspopup="dialog" aria-label="${label} · ${title}">
      <img src="${thumbnail(photo)}" alt="${title}" decoding="async">
      ${i === 0 ? '<span aria-hidden="true">+</span>' : ''}
    </button>`;
  }).join('');
  mountViewer(panel, box, photos, t, () => t(['26. Dezember','26 December','12 月 26 日']), 'pan-viewer');
}
