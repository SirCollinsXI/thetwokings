(function () {
  'use strict';

  const examples = new Map([
    ['machine', ['ARBURG', 'https://www.arburg.com/de/de/produktwelt/spritzgiessmaschinen/hydraulische-maschinen/allrounder-golden-edition/']],
    ['hopper', ['digicolor', 'https://digicolor.de/produkte/maschinentrichter/']],
    ['screw', ['Groche Technik', 'https://www.groche.com/produkte/schnecken/']],
    ['barrel', ['Groche Technik', 'https://www.groche.com/produkte/zylinder/']],
    ['nozzle', ['Groche Technik', 'https://www.groche.com/produkte/duesen-deckel/']],
    ['mold', ['HF Kunststoff', 'https://www.hf-kunststoff.de/referenzen/']]
  ]);
  const labels = {
    de: maker => 'Herstellerbilder bei ' + maker,
    en: maker => 'View product images from ' + maker,
    zh: maker => '查看 ' + maker + ' 的产品图片'
  };

  window.WilsonPartReference = function (id, language) {
    const example = examples.get(id);
    if (!example) return '';
    const [maker, url] = example;
    const label = (labels[language] || labels.de)(maker);
    return '<a class="part-reference" href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
  };
})();
