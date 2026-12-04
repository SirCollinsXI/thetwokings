'use strict';
(() => {
  const interfaceText = [
    ["Über die Entstehung der Monster-Saga","About the making of the Monster Saga","关于《怪物传奇》的创作过程"],
    ["Sams Fantasie, gemeinsam zum Leben erweckt","Bringing Sam’s imagination to life together","共同让 Sam 的想象变为现实"],
    ["Die Geschichten und Gestaltungsideen der Monster-Saga entstanden in Sams gesprochenen Gesprächen mit einer KI. Aus seinen Einfällen entwickelten sich die Abenteuer, Figuren und Bilder dieses Bandes. Sein Vater unterstützte die Ausarbeitung und übernahm den Feinschliff.","The stories and design ideas for the Monster Saga emerged from Sam’s spoken conversations with an AI. His ideas became the adventures, characters and illustrations in this volume. His father helped develop them and provided the finishing touches.","《怪物传奇》的故事和设计创意源于 Sam 与人工智能的语音对话。他的奇思妙想逐渐发展成这一卷中的冒险故事、角色和插画。他的父亲协助完善内容并进行了最后的润色。"],
    ["Die Monster-Saga war als eigenes kreatives Familienprojekt gedacht. Einen gezielt auf Minecraft ausgerichteten Fancomic zu schaffen, war dabei nicht die Absicht. Einzelne Figuren und Gestaltungselemente weisen jedoch erkennbare Ähnlichkeiten mit Minecraft auf.","The Monster Saga was conceived as an independent creative family project. It was not intended to be a Minecraft fan comic. However, some characters and design elements bear recognizable similarities to Minecraft.","《怪物传奇》原本是一个独立的家庭创意项目，并非有意创作以《我的世界》（Minecraft）为主题的同人漫画。不过，部分角色和设计元素与《我的世界》存在明显的相似之处。"],
    ["Dies ist keine offizielle Minecraft-Veröffentlichung. Das Projekt wurde von Mojang oder Microsoft nicht genehmigt und ist nicht mit ihnen verbunden.","This is not an official Minecraft publication. This project is not approved by or associated with Mojang or Microsoft.","本作品并非《我的世界》的官方出版物。本项目未经 Mojang 或 Microsoft（微软）批准，与两家公司均无关联。"],
    ["Ein kreatives Familienprojekt von Sam und seinem Vater – entstanden mit KI-Unterstützung.","A creative family project by Sam and his father, made with AI assistance.","Sam 与父亲共同创作的家庭项目，借助人工智能完成。"],
    ["Über die Entstehung der Monster-Saga ↓","About the making of the Monster Saga ↓","了解《怪物传奇》的创作过程 ↓"],
    ["Ein Familienabenteuer aus Sams Fantasie, mit KI entwickelt und von seinem Vater verfeinert.","A family adventure from Sam’s imagination, developed with AI and refined by his father.","源自 Sam 想象力的家庭冒险故事，借助人工智能创作，由父亲完善。"],
    ["Über die Entstehung →","About the making of the story →","了解创作过程 →"],
    ["Die große Monster-Saga","The Great Monster Saga","怪物传奇"],
    ["Das Herz der Abenteuer","The Heart of Adventure","冒险之心"],
    ["Monster-Kompendium · 32 Seiten","Monster compendium · 32 pages","怪物图鉴 · 共 32 页"],
    ["Öffne das Archiv des Professors, lerne die Monster kennen und folge ihren Spuren durch zwölf Kapitel.","Open the Professor’s archive, meet its monsters and follow their trail through twelve chapters.","打开教授的档案，认识怪物们，跟随它们的足迹读完十二章故事。"],
    ["Kompendium lesen →","Read the compendium →","阅读图鉴 →"],
    ["Die Bildseiten dieses Kompendiums sind auf Deutsch.","The illustrated pages of this compendium are in German.","本图鉴插画中的文字为德语。"],
    ["Seite auswählen","Choose a page","选择页面"],
    ["Seitenwahl","Page navigation","翻页导航"],
    ["Zurückblättern","Previous page","上一页"],
    ["Weiterblättern","Next page","下一页"],
    ["Zum Anfang des Buchs","Book opening","卷首"],
    ["Monster und Helden","Monsters and heroes","怪物与英雄"],
    ["Rätsel und Pläne","Puzzles and plans","谜题与计划"],
    ["Die große Reise","The great journey","伟大的旅程"],
    ["Epilog und Extras","Epilogue and extras","尾声与附录"],
    ["Öffne eine Bildseite aus dem Inhaltsverzeichnis.","Open an illustrated page from the contents below.","从下方目录打开插画页面。"]
  ];
  const pageTitles = [
    ["Titelbild","Cover","封面"],
    ["Titel und Impressum","Title and credits","扉页与署名"],
    ["Bevor du das Archiv öffnest …","Before you open the archive …","打开档案之前……"],
    ["Wegweiser durch das Professor-Archiv","A guide to the Professor’s archive","教授档案馆导览"],
    ["Inhaltsverzeichnis","Contents","目录"],
    ["Monster-Stammbaum","Monster family tree","怪物家族谱"],
    ["Das Auge aus der Schatzkammer","The eye from the treasure chamber","宝藏室之眼"],
    ["Der Mondhai erhebt sich","The Moon Shark rises","月鲨崛起"],
    ["Der Verschlinger der Geschichten","The Devourer of Stories","故事吞噬者"],
    ["Der Skorpion-Schatten","The Scorpion Shadow","蝎影"],
    ["Lumius","Lumius","卢米乌斯"],
    ["Die letzte Allianz der Freunde","The friends’ final alliance","伙伴们的最后联盟"],
    ["Charakter-Lexikon","Character guide","角色图鉴"],
    ["Titan-Steve","Titan Steve","泰坦史蒂夫"],
    ["Der Professor","The Professor","教授"],
    ["Das verschwundene Herzfragment","The missing heart fragment","消失的心之碎片"],
    ["Plan Nummer 47","Plan number 47","第47号计划"],
    ["Das Monster der Tiefe","The monster of the deep","深海巨怪"],
    ["Der Drachenkrieg","The dragon war","巨龙之战"],
    ["Die Lavawelt","The lava world","熔岩世界"],
    ["Der Held in den Tentakeln","The hero in the tentacles","被触手缠住的英雄"],
    ["Die Freunde kommen","The friends arrive","伙伴们来了"],
    ["Der Fall der Lavaform","The fall of the lava form","熔岩形态的陨落"],
    ["Die Titanenprüfung","The trial of the titans","泰坦的试炼"],
    ["Der Mondhai erhebt sich","The Moon Shark rises","月鲨崛起"],
    ["Der Verschlinger der Geschichten","The Devourer of Stories","故事吞噬者"],
    ["Die Schlacht der Erinnerungen","The battle of memories","记忆之战"],
    ["Im Herzen der Dunkelheit","In the heart of darkness","黑暗之心"],
    ["Das Herz kehrt zurück","The heart returns","圣心归来"],
    ["Das Fest der verbundenen Welten","The festival of the united worlds","相连世界的庆典"],
    ["Die Lösung des verschwundenen Herzfragments","The missing heart fragment: solution","消失的心之碎片谜题答案"],
    ["Rückseite","Back cover","封底"]
  ];
  const options = pageTitles.map((row, index) => row.map(title =>
    String(index + 1).padStart(2, '0') + ' · ' + title
  ));
  window.samWorkshopCopy = (window.samWorkshopCopy || []).concat(interfaceText, pageTitles, options);
})();
