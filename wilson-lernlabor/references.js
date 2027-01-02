(function () {
  'use strict';

  const images = new Map([
    ['machine', ['ARBURG', 'https://www.arburg.com/de/de/produktwelt/spritzgiessmaschinen/hydraulische-maschinen/allrounder-golden-edition/']],
    ['hopper', ['digicolor', 'https://digicolor.de/produkte/maschinentrichter/']],
    ['screw', ['Groche Technik', 'https://www.groche.com/produkte/schnecken/']],
    ['barrel', ['Groche Technik', 'https://www.groche.com/produkte/zylinder/']],
    ['nozzle', ['Groche Technik', 'https://www.groche.com/produkte/duesen-deckel/']],
    ['mold', ['HF Kunststoff', 'https://www.hf-kunststoff.de/referenzen/']]
  ]);

  function translated(de, en, zh) {
    return {de, en, zh};
  }

  const readings = {
    nozzle: {
      title: translated('Düsenspitze und Nadelverschluss', 'Nozzle tip and needle shut-off', '喷嘴头与针阀关闭机构'),
      topics: [
        {
          title: translated('Wo sitzt die Spitze?', 'Where is the tip?', '喷嘴头在哪里？'),
          text: translated(
            'Folge dem Schmelzekanal bis zur Angussbuchse. Dort liegt die Maschinendüsenspitze am Werkzeug an. OFS zeigt an Standardspitzen, wie Gewinde, Übergangsdurchmesser und Länge zusammenpassen.',
            'Follow the melt channel to the sprue bush. This is where the machine nozzle tip meets the mould. OFS shows how the thread, transition bore and length fit together on standard tips.',
            '沿熔体流道找到浇口套。机器喷嘴头就在这里与模具接触。OFS 的标准喷嘴头示例展示了螺纹、过渡孔径和长度如何匹配。'
          ),
          links: [['https://www.ofs-filtersysteme.de/de/produkte/maschinenduesen/duesenspitzen/standardloesungen.html', translated('OFS · Standarddüsenspitzen', 'OFS · standard nozzle tips', 'OFS · 标准喷嘴头')]]
        },
        {
          title: translated('Was öffnet die Nadel?', 'What opens the needle?', '阀针如何打开？'),
          text: translated(
            'Die offene Düse im Modell hat einen freien Schmelzekanal. Bei der Verschlussdüse Typ A von Herzog hält eine Feder die Nadel geschlossen. Steigt der Schmelzedruck ausreichend, öffnet die Nadel gegen die Federkraft.',
            'The open nozzle in the model has an unobstructed melt channel. A spring holds the needle closed in the Herzog Type A shut-off nozzle. When melt pressure overcomes the spring force, the needle opens.',
            '模型中的开放式喷嘴具有畅通的熔体流道。Herzog A 型针阀喷嘴依靠弹簧使阀针保持关闭。当熔体压力克服弹簧力时，阀针打开。'
          ),
          links: [
            ['https://www.herzogsystemsag.com/produkte/nadelverschluss/a-federbetaetigt/', translated('Herzog · Federbetätigung', 'Herzog · spring action', 'Herzog · 弹簧机构')],
            ['https://www.ofs-filtersysteme.de/de/produkte/verschlussduesen', translated('OFS · Verschlussbauarten', 'OFS · shut-off designs', 'OFS · 自锁喷嘴结构')]
          ]
        }
      ]
    },
    screw: {
      title: translated('Schneckenzonen und Rückstromsperren', 'Screw zones and non-return valves', '螺杆分区与止逆阀'),
      topics: [
        {
          title: translated('Vom Granulat zur Schmelze', 'From pellets to melt', '从颗粒到熔体'),
          text: translated(
            'In der Einzugszone nimmt die Schnecke Granulat auf. In der Kompressionszone wird der Schneckenkanal flacher. Der vordere Abschnitt heißt Meteringzone oder Ausstoßzone und fördert Schmelze zur Spitze.',
            'The feed zone takes in pellets. In the compression zone the screw channel becomes shallower. The metering zone delivers melt towards the tip. German sources call this section Meteringzone or Ausstoßzone.',
            '加料段接收颗粒。进入压缩段后，螺槽逐渐变浅。前端的计量段将熔体送往螺杆头。德语资料将计量段称为 Meteringzone 或 Ausstoßzone。'
          ),
          links: [
            ['https://www.emsgrivory.com/fileadmin/user_upload/EMS-GRIVORY/documents/Brochures/German/7005_Spritzgiessen_01-2023_de_web.pdf#page=3', translated('EMS-GRIVORY · Schneckengeometrie', 'EMS-GRIVORY · screw geometry', 'EMS-GRIVORY · 螺杆几何结构')],
            ['https://www.albis.com/dam/jcr%3A4b480f67-020b-4989-b090-59612f9ec1a5/LANXESS_-_Verarbeitungsdaten_fuer_den_Spritzgiesser_-_LXS-HPM-006DE_-_2017-10.pdf#page=4', translated('LANXESS · Dreizonenschnecke', 'LANXESS · three-zone screw', 'LANXESS · 三段式螺杆')]
          ]
        },
        {
          title: translated('Was schließt beim Einspritzen?', 'What closes during injection?', '注射时什么部件关闭？'),
          text: translated(
            'Die Rückstromsperre an der Schneckenspitze lässt beim Dosieren Schmelze in den Schneckenvorraum. Beim Einspritzen schließt sie gegen Rückfluss. Je nach Bauart dichtet ein axial beweglicher Sperrring oder eine Kugel. Milacron führt auch einen Kurzhub-Sperrring auf.',
            'During screw recovery, melt passes the non-return valve into the space ahead of the screw. During injection the valve closes against backflow. An axially moving ring or a ball forms the seal, depending on the design. Milacron also lists a short-stroke slider ring.',
            '计量时，熔体经螺杆头的止逆阀进入螺杆前端的储料空间。注射时，止逆阀关闭以阻止熔体倒流。不同结构分别通过轴向移动的止逆环或钢球密封。Milacron 还列有短行程止逆环。'
          ),
          links: [
            ['/wilson-lernlabor/rsp-labor.html?from=lab', translated('Rückstromsperren · Interaktives Labor', 'Non-return valves · Interactive lab', '止逆阀 · 交互实验室'), true],
            ['https://www.wittmann-group.com/sites/default/files/2021-09/plastifiziereinheit_de_2021-09_web_0.pdf#page=11', translated('WITTMANN · Ring und Kugel', 'WITTMANN · ring and ball designs', 'WITTMANN · 环式和球式止逆阀')],
            ['https://www.milacron.com/wp-content/uploads/2025/09/C-Serie-0925-A4-Prospekt-DE_k0.pdf#page=19', translated('Milacron · Kurzhub-Sperrring (DE)', 'Milacron · short-stroke ring (DE)', 'Milacron · 短行程止逆环（德文）')],
            ['https://www.milacron.com/wp-content/uploads/2025/09/C-Serie-0925-A4-Prospekt-EN_k0.pdf#page=19', translated('Milacron · Short-stroke ring (EN)', 'Milacron · short-stroke slider ring (EN)', 'Milacron · 短行程止逆环（英文）')]
          ]
        }
      ]
    },
    barrel: {
      title: translated('Einzug, Heizbänder und Stellgrad', 'Feed throat, heater bands and heater output', '进料口、加热圈与加热输出'),
      topics: [
        {
          title: translated('Wo wird gekühlt?', 'Which part is cooled?', '冷却的是哪个部位？'),
          text: translated(
            'Das Granulat fällt durch den Einfüllstutzen in den Zylinder. Eine Wasserkühlung am Stutzen kann verhindern, dass Körner dort vorzeitig erweichen und eine Brücke bilden. Entlang des Zylinders liegen getrennte Heizzonen. Auch die Düse kann eine eigene Regelzone haben.',
            'Pellets fall through the feed throat into the barrel. Water cooling at the throat can keep pellets from softening early and bridging there. The barrel has separate heater zones. The nozzle can have its own control zone too.',
            '颗粒经进料口进入料筒。进料口可用水冷却，防止颗粒在此提前软化并架桥。沿料筒分布着多个独立加热区，喷嘴也可以有单独的温控区。'
          ),
          links: [
            ['https://www.lyondellbasell.com/globalassets/lyb/our-solutions/products/documents/polymers-technical-literature/tech-topic-minimize-oxidation.pdf?id=14300#page=2', translated('LyondellBasell · Einzugskühlung', 'LyondellBasell · feed throat cooling', 'LyondellBasell · 进料口冷却')],
            ['https://www.avient.com/resources/knowledge-base/article/injection-molding-mold-processing', translated('Avient · Temperaturzonen', 'Avient · temperature zones', 'Avient · 温控分区')]
          ]
        },
        {
          title: translated('Worauf beziehen sich 450 °C?', 'What does 450 °C refer to?', '450 °C 指什么温度？'),
          text: translated(
            'Auf die maximale Einsatztemperatur an der Heizfläche eines bestimmten Bands. Ihne & Tesch nennt für Typ Z mit Glimmer 280 °C, für Typ KHK mit Keramik 400 °C und für den mineralisolierten Typ M 450 °C. Die passende Massetemperatur richtet sich nach dem Kunststoff.',
            'It is the maximum operating temperature at the heated surface of one specific band. Ihne & Tesch lists 280 °C for mica Type Z, 400 °C for ceramic Type KHK and 450 °C for mineral-insulated Type M. The appropriate melt temperature depends on the polymer.',
            '它指某一型号加热圈发热面的最高使用温度。Ihne & Tesch 给出的上限分别为：云母绝缘 Z 型 280 °C，陶瓷绝缘 KHK 型 400 °C，矿物绝缘 M 型 450 °C。合适的熔体温度取决于所用塑料。'
          ),
          links: [['https://www.elektrowaermetechnik.de/produkte/heizbaender/m-mc.html?cid=8489&file=files/01-Deutsch/02-Produkte/01-Heizbaender/pdfs/Heizbaender-Technische-Daten.pdf#page=2', translated('Ihne & Tesch · Datenblatt', 'Ihne & Tesch · data sheet', 'Ihne & Tesch · 技术数据表')]]
        },
        {
          title: translated('0 % und trotzdem über Soll?', 'Above setpoint at 0% output?', '输出为 0%，温度却超过设定值？'),
          text: translated(
            'Bei zeitproportionaler Regelung bedeuten 25 % Stellgrad bei 10 s Schaltperiode 2,5 s Heizanforderung. Bleibt die Zone im laufenden Zyklus trotz 0 % Heizanforderung über Soll, kann Scherwärme beitragen. Prüfe den gemessenen Heizstrom. Auch ein defektes Halbleiterrelais kann weiter Strom leiten.',
            'With time-proportional control, 25% output over a 10 s period calls for heat for 2.5 s. If the measured temperature stays above setpoint at 0% during production, shear heating may contribute. Check the measured heater current. A failed solid-state relay can still conduct.',
            '采用时间比例控制时，开关周期为 10 秒，25% 的加热输出表示请求通电 2.5 秒。生产中若输出为 0% 而实测温度仍高于设定值，剪切生热可能是原因之一。还应查看实测加热电流，固态继电器故障时可能持续导通。'
          ),
          links: [
            ['https://www.jumo.net/attachments/JUMO/attachmentdownload?id=165854#page=66', translated('JUMO · Stellgrad', 'JUMO · duty cycle', 'JUMO · 占空比')],
            ['https://www.avient.com/resources/knowledge-base/article/injection-molding-mold-processing', translated('Avient · Scherwärme bei TPE', 'Avient · shear heating in TPEs', 'Avient · TPE 的剪切生热')],
            ['https://files.omron.eu/downloads/latest/manual/en/h156_e5_n_users_manual_en.pdf#page=109', translated('OMRON · Heizstrom', 'OMRON · heater current', 'OMRON · 加热电流')]
          ]
        }
      ]
    }
  };

  const imageLabel = {
    de: maker => 'Herstellerbilder bei ' + maker,
    en: maker => 'View product images from ' + maker,
    zh: maker => '查看 ' + maker + ' 的产品图片'
  };

  function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function link(url, label) {
    return '<a class="part-reference" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(label) + '</a>';
  }

  window.WilsonPartReference = function (id, language) {
    const example = images.get(id);
    if (!example) return '';
    const lang = ['de', 'en', 'zh'].includes(language) ? language : 'de';
    const [maker, url] = example;
    const imageLink = link(url, imageLabel[lang](maker));
    const reading = readings[id];
    if (!reading) return imageLink;

    const topics = reading.topics.map(topic => {
      const links = topic.links.map(([href, label, withLanguage]) =>
        link(withLanguage ? href + '&lang=' + lang : href, label[lang])).join('');
      return '<div class="part-reading-topic"><strong>' + escapeHtml(topic.title[lang]) + '</strong><p>' +
        escapeHtml(topic.text[lang]) + '</p><div class="part-reading-links">' + links + '</div></div>';
    }).join('');

    const en37Lab = id === 'nozzle' ? link('/wilson-lernlabor/en37-labor.html?from=lab&lang=' + lang,
      translated('EN 37 · Interaktives Düsenlabor', 'EN 37 · Interactive nozzle lab', 'EN 37 · 交互式喷嘴实验室')[lang]) : '';

    return imageLink + en37Lab + '<details class="part-reading"><summary>' + escapeHtml(reading.title[lang]) + '</summary>' + topics + '</details>';
  };
})();
