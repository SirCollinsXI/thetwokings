// Each observation has one next action. The index is also used in cooking mode.
// Covers are editorial retouches. Step photos document the real cooking states.
// The recovered tomato-pan original has a wider crop and gentle tonal correction.
export const moments = {
  baggers: [
    {
      step:4, photo:'tuch', focus:'50% 50%', turn:'left',
      label:['Auswringen','Squeeze','挤水'],
      alt:['Geriebene Kartoffeln und Zwiebeln fest im Küchentuch eingedreht','Grated potatoes and onions twisted tightly in a tea towel','土豆和洋葱丝紧紧裹在拧起的厨房布里'],
      question:['Wann hörst du auf zu drücken?','When should you stop squeezing?','挤到什么程度刚好？'],
      note:['Unsere ursprüngliche Menge: 1,5 kg Kartoffeln vor dem Schälen, dazu Zwiebeln. Nach dem Auswringen waren es 550 g – ein Messwert, kein Zielgewicht. Entscheidend ist, dass nur noch wenig Flüssigkeit austritt.','Our original batch used 1.5 kg of potatoes before peeling, plus onions. It weighed 550 g after squeezing: a measurement, not a target. Stop when only a little liquid comes out.','当时用了去皮前重 1.5 公斤的土豆，另加洋葱。挤水后是 550 克，这是实测值，不是目标重量。只有少量液体流出时即可停止。'],
      choices:[
        [['Es tropft noch','Still dripping','还在滴水'],['Teile die Masse auf. In kleinen Portionen lässt sich das Tuch leichter auswringen.','Work in smaller batches so the cloth is easier to twist.','分成小份再拧，省力也更容易挤匀。']],
        [['Kaum noch Flüssigkeit','Very little liquid','只有少量液体'],['Dann kannst du aufhören. Die Masse darf feucht und krümelig bleiben. Jetzt die Eier einrühren.','You can stop now. The mixture can stay moist and crumbly. Mix in the eggs next.','这时就可以停止，混合物可以保持微湿松散。接着拌入鸡蛋。']],
        [['Mehr als 550 g','Over 550 g','超过 550 克'],['Die 550 g stammen aus unserer ursprünglichen Menge und sind kein Zielgewicht. Tritt beim Drücken nur noch wenig Flüssigkeit aus, kannst du die Masse so verwenden.','The 550 g came from our original batch and is not a target. If only a little liquid comes out when you squeeze, use the mixture as it is.','550 克只是当时那一盆的实测值，不是目标重量。挤压时只有少量液体流出，就可以继续下一步。']]
      ]
    },
    {
      step:6, photo:'probe', focus:'37% 49%',
      label:['Probebagger','Test pancake','先试煎'],
      alt:['Ein kleiner flach gedrückter Bagger brutzelt in der Pfanne','A single small, flat potato pancake sizzling in the pan','锅里先煎一小块压扁的土豆饼'],
      question:['Was macht der erste Bagger?','How is the first pancake doing?','第一块饼煎得怎么样？'],
      note:['Ein Löffel Teig genügt zum Testen. Bei uns ergab die ganze Schüssel neun Baggers.','One spoonful is enough for a test. Our whole batch made nine pancakes.','先用一勺面糊试煎。那天一盆一共煎了九块。'],
      choices:[
        [['Zerfällt','Falls apart','一翻就散'],['Lass die Unterseite erst eine Kruste bilden. Zerfällt auch der nächste Versuch und ist der Teig sehr nass, rühre wenig Mehl ein.','Let a crust form underneath before turning. If the next one still breaks and the batter is wet, stir in a little flour.','先让底面煎出一层脆壳再翻。下一块仍然散、面糊很湿时，再加少许面粉。']],
        [['Wird schnell dunkel','Browns too fast','上色太快'],['Reduziere die Hitze. Drück den nächsten Bagger dünner, damit die Mitte Zeit zum Garen hat.','Lower the heat. Press the next one a little thinner so the middle has time to cook.','调低火力。下一块再压薄些，让中间有时间熟透。']],
        [['Rand wird knusprig','Edges are crisping','边缘变脆'],['Heb eine Ecke mit dem Pfannenwender an. Ist die Unterseite goldbraun und stabil, wende den Bagger.','Lift one edge with the spatula. Turn it once the underside is golden and holds together.','用锅铲轻轻掀起一角，底面金黄且定型就可以翻面。']]
      ]
    },
    {
      step:6, photo:'teller', focus:'30% 42%',
      label:['Servieren','Serve','上桌'],
      alt:['Goldbrauner Bagger neben Apfelmus und Kräuterquark auf dem Gartentisch','Golden potato pancake with apple sauce and herb quark on the garden table','花园餐桌上的金黄土豆饼，配苹果泥和香草夸克乳酪'],
      question:['Schon Zeit zum Anrichten?','Ready to serve?','可以装盘了吗？'],
      note:['Nach drei Minuten haben wir zum ersten Mal nachgesehen. Schau auch in die Mitte.','We first checked after three minutes. Look at the centre too.','我们在三分钟左右第一次查看。也要看饼心。'],
      choices:[
        [['Unten noch blass','Pale underneath','底面还白'],['Gib der ersten Seite noch etwas Zeit. Heb den Rand erneut an, sobald er Farbe bekommt.','Give the first side more time. Check underneath again when the edge takes on colour.','第一面再煎一会儿。边缘开始上色后，掀起看看底面。']],
        [['Mitte noch roh','Raw in the middle','中间还生'],['Bei reduzierter Hitze weiterbraten, bis der Bagger auch innen durchgegart ist. Den nächsten flacher drücken.','Cook over a lower heat until the centre is cooked through. Flatten the next one a little more.','调低火力，继续煎至中心熟透。下一块再压扁一些。']],
        [['Goldbraun und gar','Golden and cooked','金黄熟透'],['Kurz auf Küchenpapier abtropfen lassen. Gleich mit kaltem Kräuterquark und Apfelmus auf den Tisch.','Drain briefly on kitchen paper and serve straight away with cold herb quark and apple sauce.','在厨房纸上稍微沥油，趁热配冷藏的香草夸克乳酪和苹果泥上桌。']]
      ]
    }
  ],
  spaghetti: [
    {
      step:2, photo:'zwiebel', focus:'42% 42%',
      label:['Zwiebel','Onion','洋葱'],
      alt:['Schon deutlich gebräunte rote Zwiebeln neben dem Pfannenwender','Red onion pieces already deeply browned beside a spatula','锅铲旁的红洋葱已经明显变成褐色'],
      question:['Welche Farbe hat deine Zwiebel?','What colour is your onion?','你的洋葱是什么颜色？'],
      note:['Auf diesem Foto waren wir schon spät dran. Die Tomaten standen zum Glück bereit.','We nearly missed the moment in this photo. Luckily the tomatoes were ready.','照片里洋葱已经炒得有点过了。还好番茄就在手边。'],
      choices:[
        [['Hell und weich','Pale and soft','透亮变软'],['Rühre den Knoblauch für 20–30 Sekunden unter. Sobald er duftet, gib die frischen Tomaten dazu.','Stir in the garlic for 20–30 seconds. Add the fresh tomatoes as soon as it smells fragrant.','加入蒜末翻炒 20–30 秒，闻到蒜香就放入新鲜番茄。']],
        [['Braun wie im Bild','Brown like this','像图中这样焦黄'],['Zieh die Pfanne kurz vom Herd. Gib Knoblauch, Tomaten und Soße jetzt zusammen dazu. Lass die Zwiebel nicht weiter bräunen.','Take the pan off the heat briefly. Add garlic, tomatoes and sauce together now to stop the onion browning further.','锅先离火。现在把蒜、番茄和酱一起加进去，别再让洋葱继续上色。']],
        [['Schwarz und bitter','Black and bitter','发黑发苦'],['Nimm verbrannte Stücke heraus. Ist die ganze Zwiebel verbrannt, starte mit frischer Zwiebel bei weniger Hitze.','Remove burnt pieces. If the whole onion has burnt, start again with a fresh one over lower heat.','挑出焦黑的部分。如果全部焦苦，换新洋葱，调低火力重来。']]
      ]
    },
    {
      step:3, photo:'tomaten-garten', focus:'50% 50%', responsive:true, fullFrame:true,
      label:['Tomaten','Tomatoes','番茄'],
      alt:['Gartentomaten und Knoblauch bei den gebräunten Zwiebeln','Garden tomatoes and garlic added to the browned onions','焦黄的洋葱中加入了蒜和自家种的小番茄'],
      question:['Was hast du gerade zur Hand?','What do you have on hand?','手边有什么？'],
      note:['Erst waren es zwei Tomaten, dann fanden wir noch ein paar. Die Pizzasoße aus dem Vorrat war die Basis.','We started with two tomatoes and found a few more. Pizza sauce from the cupboard was the base.','起初只有两颗番茄，后来又找到了几颗。酱底用的是家里现成的披萨酱。'],
      choices:[
        [['Nur zwei Tomaten','Just two tomatoes','只有两颗番茄'],['Viertle beide und gib sie dazu. Auch eine kleine Ernte bringt fruchtige Stücke in die Soße.','Quarter both and add them. Even a small harvest gives you bites of fresh tomato.','两颗都切成四瓣放进去。少量鲜番茄也能给酱汁增添果肉和鲜味。']],
        [['Dose und Glas','A tin and a jar','罐头和瓶装酱'],['Beides lässt sich mischen. Die Menge in der Zutatenliste ist ein Richtwert. Probier vor dem Salzen, denn Pizzasoße ist oft schon gewürzt.','You can combine them. Use the ingredient list as a guide. Taste before salting as pizza sauce is often seasoned.','两种可以混用，用量参考食材表。披萨酱通常已调味，先尝再加盐。']],
        [['Zwiebel schon braun','Onion already brown','洋葱已经焦黄'],['Gib die Soße gleich zu den frischen Tomaten und lass alles sanft köcheln. Die zwei Minuten Anbraten entfallen.','Add the sauce with the fresh tomatoes and simmer gently. Skip the two minutes of frying.','鲜番茄和酱一起下锅，转小火慢炖，省去两分钟的翻炒。']]
      ]
    },
    {
      step:5, photo:'wasser', focus:'62% 40%',
      label:['Nudelwasser','Pasta water','煮面水'],
      alt:['Ein Löffel Nudelwasser über der roten Soße direkt neben dem Pastatopf','A spoonful of pasta water over the red sauce beside the pasta pot','面锅旁，勺子盛着煮面水，停在红色酱汁上方'],
      question:['Wie läuft die Soße vom Löffel?','How does the sauce slip off a spoon?','酱汁从勺子上怎样滑落？'],
      note:['Wir haben vor dem Abgießen eine Tasse Nudelwasser aufgehoben. Vier Löffel reichten für den Anfang.','We saved a cup of pasta water before draining. Four spoonfuls got us started.','沥面前我们留了一杯煮面水，先用了四勺。'],
      choices:[
        [['Bleibt kleben','Sticks to it','粘在勺上'],['Rühre etwas von den {n} EL Nudelwasser für deine Menge ein. Prüfe nach jedem Löffel, wie die Soße fließt.','Stir in some of the {n} tbsp of pasta water for your batch. Check after each spoonful.','按你选的分量，先备好 {n} 汤匙煮面水。逐勺拌入，每加一勺就看看浓稠度。']],
        [['Überzieht ihn leicht','Coats it lightly','薄薄挂勺'],['Jetzt die Spaghetti direkt mit der Soße vermengen. Lass das Abspülen und das zusätzliche Öl weg, damit die Soße gut haftet.','Toss the spaghetti with the sauce now. Skip rinsing and extra oil so the sauce clings.','现在把意面和酱拌匀。无需冲洗或额外加油，酱会更容易裹住面条。']],
        [['Läuft wie Wasser','Runs like water','像水一样淌下'],['Stell die Tasse erst einmal beiseite. Lass die Soße ohne Deckel etwas einköcheln und mach die Löffelprobe noch einmal.','Set the cup aside for now. Simmer the sauce uncovered a little longer, then check it again.','先把杯子放在一旁。开盖小火收汁，再用勺子试一次。']]
      ]
    }
  ]
};
