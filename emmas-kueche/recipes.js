// Each ingredient stores the original batch amount (or range), followed by DE, EN and ZH.
export const recipes = {
  baggers: {
    used: [[6,7,8],[0,1],[0,1],[],[2,3,4],[5,9]],
    // Measured totals for the original batch, keyed by cooking step (one-based).
    weights: {
      4: {grams:550, label:['Gesamtgewicht nach dem Auswringen', 'Total after squeezing', '挤水后的总重']},
      5: {grams:680, label:['Gesamtgewicht mit Ei vor dem Mehl', 'Total with egg before adding flour', '加蛋后、加面粉前的总重']}
    },
    title: ['Fränkische Baggers', 'Franconian potato pancakes', '法兰克尼亚土豆饼'],
    label: ['Aus der Pfanne', 'From the skillet', '平底锅美味'],
    time: ['ca. 1 Std. Vorbereitung', 'about 1 hr prep', '准备约 1 小时'],
    note: ['ca. 3–4 Min. je Seite', 'about 3–4 min per side', '每面约 3–4 分钟'],
    intro: [
      'Am Rand knusprig, in der Mitte saftig. Zum ersten Baggers gibt’s kühlen Kräuterquark, zum zweiten einen Löffel Apfelmus.',
      'Crisp edges and a tender centre. Try the first one with chilled herb quark and the next with a spoonful of apple sauce.',
      '边缘酥脆，内里软嫩。第一块配冰凉的香草夸克乳酪，第二块再加一勺苹果酱。'
    ],
    tip: [
      'Kartoffeln geben unterschiedlich viel Wasser ab. Hör auf zu drücken, sobald nur noch wenig Flüssigkeit austritt. Unsere 550 g nach dem Auswringen und 680 g mit Ei waren Messwerte der ursprünglichen Menge, keine Zielgewichte.',
      'Potatoes release different amounts of water. Stop squeezing when only a little liquid comes out. Our 550 g after squeezing and 680 g with egg were measurements of the original batch, not target weights.',
      '土豆的含水量各不相同。挤到只有少量液体流出就可以了。挤水后 550 克、加蛋后 680 克是当时那一盆的实测值，不是目标重量。'
    ],
    ingredients: [
      [1500, 'g mehligkochende Kartoffeln (vor dem Schälen)', 'g floury potatoes (before peeling)', '克粉质土豆（去皮前称重）'],
      [[2,3], 'kleine rote Zwiebeln', 'small red onions', '个小红洋葱'],
      [2, 'Eier', 'eggs', '个鸡蛋'],
      [2, 'gehäufte EL Pizzamehl oder Weizenmehl Type 405', 'heaped tbsp pizza flour or German type 405 flour', '满汤匙披萨面粉或德国 405 型小麦粉'],
      [null, 'Salz, Pfeffer und eine Prise Muskat', 'Salt, pepper and a pinch of nutmeg', '盐、黑胡椒和少许肉豆蔻粉'],
      [null, 'Reichlich Rapsöl zum Ausbacken', 'Plenty of rapeseed oil for frying', '适量菜籽油，用于煎制'],
      [500, 'g Speisequark (40 % Fett i. Tr.)', 'g full-fat quark (40% fat in dry matter)', '克全脂夸克乳酪（干物质含脂 40%）'],
      [null, 'Ein Schuss Milch', 'A splash of milk', '少许牛奶'],
      [[30,40], 'g TK-Kräuter', 'g frozen herbs', '克冷冻混合香草'],
      [null, 'Apfelmus zum Servieren', 'Apple sauce to serve', '搭配用的苹果酱']
    ],
    steps: [
      [
        ['Kräuterquark kalt stellen', 'Quark mit etwas Milch glatt rühren. Die Kräuter unterheben, mit Salz und Pfeffer abschmecken und bis zum Essen kalt stellen.'],
        ['Chill the herb quark', 'Stir a little milk into the quark until smooth. Fold in the herbs, season with salt and pepper and chill until serving.'],
        ['冷藏香草乳酪', '夸克乳酪中加少许牛奶，搅拌至顺滑。拌入香草，用盐和黑胡椒调味，放入冰箱冷藏。']
      ], [
        ['Schälen', 'Kartoffeln und rote Zwiebeln schälen. Stell eine große Schüssel, eine Vierkantreibe und ein sauberes Geschirrtuch bereit.'],
        ['Peel the vegetables', 'Peel the potatoes and red onions. Get a large bowl, a box grater and a clean tea towel ready.'],
        ['去皮', '土豆和红洋葱去皮。准备一个大碗、一个四面刨丝器和一块干净的厨房布。']
      ], [
        ['Fein reiben', 'Kartoffeln und Zwiebeln auf der feinen Seite der Reibe reiben. Die letzten kleinen Stücke mit dem Messer fein würfeln.'],
        ['Grate finely', 'Grate the potatoes and onions on the fine side of the grater. Finely dice the small ends with a knife.'],
        ['擦细丝', '用细孔面把土豆和洋葱擦成细丝，最后剩下的小块用刀切成细丁。']
      ], [
        ['Kräftig auswringen', 'Kartoffeln und Zwiebeln portionsweise im Tuch auswringen, bis nur noch wenig Flüssigkeit austritt. Die Masse darf feucht und krümelig bleiben. Nicht auf ein bestimmtes Gewicht auspressen.'],
        ['Squeeze well', 'Twist the grated potatoes and onions in a tea towel in small batches until only a little liquid comes out. The mixture can stay moist and crumbly. Do not squeeze to reach a particular weight.'],
        ['挤去水分', '把土豆洋葱丝分次用厨房布包好，拧到只有少量液体流出即可。混合物可以保持微湿松散，不要为了达到某个重量而继续挤压。']
      ], [
        ['Teig mischen', 'Die Kartoffel-Zwiebel-Masse zuerst mit Ei verrühren. Anschließend Mehl, Salz, Pfeffer und Muskat gleichmäßig untermischen.'],
        ['Mix the batter', 'Combine the potato and onion mixture with the beaten egg. Then mix in the flour, salt, pepper and nutmeg until evenly combined.'],
        ['拌匀', '先把鸡蛋拌入挤过水的土豆洋葱丝中，再加入面粉、盐、黑胡椒和肉豆蔻粉，搅拌均匀。']
      ], [
        ['Goldbraun ausbacken', 'Den Pfannenboden mit Rapsöl bedecken und erhitzen. Erst einen kleinen Probebagger flach drücken und braten. Nach etwa 3 Minuten die Unterseite prüfen; erst goldbraun und stabil wenden. Die zweite Seite etwa 3–4 Minuten braten, bis auch die Mitte gar ist. Bräunt er zu schnell, Hitze reduzieren. Dann die übrigen esslöffelweise ausbacken, kurz auf Küchenpapier abtropfen lassen und heiß mit Kräuterquark und Apfelmus servieren.'],
        ['Fry until golden', 'Cover the bottom of the pan with rapeseed oil and heat it. First flatten and fry one small test pancake. Check underneath after about 3 minutes; turn only when golden and firm. Fry the second side for about 3–4 minutes, until the centre is cooked through. Lower the heat if it browns too quickly. Fry the remaining spoonfuls, drain briefly on kitchen paper and serve hot with herb quark and apple sauce.'],
        ['煎至金黄', '锅底铺一层菜籽油并加热。先放少量面糊压平，试煎一小块。约 3 分钟后查看底面，待金黄且定型再翻面。另一面再煎约 3–4 分钟，直到中心熟透；若上色太快就调低火力。再把剩余面糊逐勺煎好，用厨房纸稍微沥油，趁热配香草乳酪和苹果酱享用。']
      ]
    ]
  },
  spaghetti: {
    used: [[2,3,5],[2,4],[3,5,1],[0],[7,6],[8]],
    title: ['Spaghetti mit Tomaten aus dem Garten', 'Spaghetti with garden tomatoes', '自家番茄意大利面'],
    label: ['Aus dem Garten', 'From the garden', '菜园鲜味'],
    time: ['25–30 Min.', '25–30 min', '25–30 分钟'],
    note: ['3–4 Portionen', 'Serves 3–4', '3–4 人份'],
    intro: [
      'Eine Handvoll sonnengereifter Tomaten trifft auf Pizzasoße aus dem Vorrat. Ein Schluck Nudelwasser bindet alles an die Spaghetti.',
      'A handful of ripe tomatoes meets pizza sauce from the pantry. A splash of pasta water brings the sauce and spaghetti together.',
      '一把熟透的小番茄，加上家里现成的披萨酱。一点煮面水让酱汁裹住每一根意面。'
    ],
    tip: [
      'Schau auf die Zwiebeln. Sind sie schon kräftig braun, zieh die Pfanne kurz vom Herd und gib gleich die Tomaten und die Soße dazu.',
      'Watch the onion. If it is already deep brown, take the pan off the heat briefly and add the tomatoes and sauce straight away.',
      '留意洋葱的颜色。如果已经焦黄，就先把锅移开，马上放入番茄和披萨酱。'
    ],
    ingredients: [
      [400, 'g trockene Spaghetti', 'g dried spaghetti', '克干意大利面'],
      [[500,700], 'g Pizzasoße als Richtwert', 'g pizza sauce, approximately', '克披萨酱（参考量）'],
      [1, 'mittelgroße rote Zwiebel', 'medium red onion', '个中等大小的红洋葱'],
      [[1,2], 'Knoblauchzehen', 'garlic cloves', '瓣大蒜'],
      [[1,1.5], 'EL Rapsöl', 'tbsp rapeseed oil', '汤匙菜籽油'],
      [7, 'kleine Gartentomaten, ungefähr', 'small garden tomatoes, roughly', '个小番茄（约）'],
      [[1,2], 'TL TK-8-Kräuter-Mischung', 'tsp frozen eight-herb mix', '茶匙冷冻八香草混合料'],
      [4, 'EL Nudelwasser zum Start', 'tbsp pasta water to start', '汤匙煮面水起步'],
      [null, 'Salz, nach Wunsch Cayennepfeffer und geriebener Käse', 'Salt, optional cayenne and grated cheese', '盐，另可搭配辣椒粉和芝士碎']
    ],
    steps: [
      [
        ['Alles aufs Brett', 'Die Zwiebel schälen und klein schneiden, den Knoblauch hacken. Tomaten waschen und vierteln.'],
        ['Prep the vegetables', 'Peel and chop the onion and mince the garlic. Wash and quarter the tomatoes.'],
        ['准备食材', '洋葱去皮切碎，大蒜切末。番茄洗净，每个切成四瓣。']
      ], [
        ['Zwiebel weich dünsten', 'Rapsöl bei mittlerer Hitze erwärmen. Die Zwiebel unter Rühren etwa 3–7 Minuten weich dünsten. Bräunt sie schon kräftig, die Pfanne kurz vom Herd ziehen.'],
        ['Soften the onion', 'Heat the rapeseed oil over medium heat. Stir the onion for about 3–7 minutes until soft. If it gets quite brown, briefly take the pan off the heat.'],
        ['炒软洋葱', '用中火加热菜籽油，放入洋葱翻炒约 3–7 分钟至变软。如果洋葱已明显焦黄，先把锅移离火源。']
      ], [
        ['Knoblauch und Tomaten dazugeben', 'Knoblauch 20–30 Sekunden mitdünsten, dann die Tomaten etwa 2 Minuten mitgaren. Pizzasoße einrühren. Ist die Zwiebel schon braun, Knoblauch, Tomaten und Soße direkt zusammen zugeben.'],
        ['Add the garlic and tomatoes', 'Cook the garlic for 20–30 seconds, then the tomatoes for about 2 minutes. Stir in the pizza sauce. If the onion is already brown, add the garlic, tomatoes and sauce together right away.'],
        ['加入蒜末和番茄', '放入蒜末炒 20–30 秒，再加番茄炒约 2 分钟，拌入披萨酱。若洋葱已焦黄，直接一起加入蒜末、番茄和披萨酱。']
      ], [
        ['Soße und Pasta parallel kochen', 'Die Soße etwa 10 Minuten sanft köcheln lassen und weiche Tomaten leicht zerdrücken. Währenddessen die Spaghetti in Salzwasser nach Packungsangabe bissfest kochen.'],
        ['Cook the sauce and pasta', 'Simmer the sauce gently for about 10 minutes, lightly crushing the soft tomatoes. Meanwhile cook the spaghetti al dente in salted water according to the packet.'],
        ['同时煮酱和面', '酱汁小火煮约 10 分钟，把变软的番茄轻轻压碎。同时按包装说明用盐水把意面煮到有嚼劲。']
      ], [
        ['Nudelwasser aufheben', 'Vor dem Abgießen eine Tasse Kochwasser abschöpfen. Mit der abgemessenen Menge die Soße lockern. Die gefrorenen Kräuter die letzten 2–3 Minuten mitköcheln lassen. Probieren und bei Bedarf salzen.'],
        ['Save the pasta water', 'Reserve a cup of cooking water before draining. Stir the amount listed in the ingredients into the sauce. Simmer with the frozen herbs for the last 2–3 minutes. Taste and add salt if needed.'],
        ['留一杯煮面水', '沥面之前舀出一杯煮面水，按食材表的用量先加一部分到酱汁里。最后 2–3 分钟加入冷冻香草同煮，尝过后再酌量加盐。']
      ], [
        ['Alles im Topf vermengen', 'Die Spaghetti abgießen, weder abspülen noch ölen. Im großen Topf mit der Soße vermengen. Bei Bedarf schluckweise Nudelwasser ergänzen. Käse und etwas Cayenne nach Geschmack direkt am Tisch dazugeben.'],
        ['Bring it all together', 'Drain the spaghetti without rinsing or oiling it. Toss with the sauce in a large pot, adding splashes of pasta water as needed. Offer grated cheese and a pinch of cayenne at the table.'],
        ['拌面上桌', '意面沥干，无需冲洗或拌油。在大锅里与酱汁拌匀，按需一点点补加煮面水。上桌后可按口味加入芝士碎和少量辣椒粉。']
      ]
    ]
  }
};
