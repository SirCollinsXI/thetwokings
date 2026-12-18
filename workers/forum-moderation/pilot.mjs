import {safeForAuto} from '../../functions/_lib/forum-policy.mjs';

// The first shadow pilot admits a small, auditable vocabulary. Never infer anonymity
// merely from the absence of a match in the local risk rules. Unknown text stays local.
const glossary = new Set(`
a about afternoon ai als am an and anlegen answer antwort are at auch auf ausprobieren
aussprache basilikum bass baue bauen beat bedeutet bei beim beispiel beispiele besser between
bild bilder bildschirm black bleibt bleistift boat boot bridge bring brücke build button cable
can card check cheese chorus compare computer cooking could curve curves cushion dank danke das
day dein deine dem den der des deutsch die difference different dill dish do does drawing drums
du dunkles easy ein eine einem einen einer einfach english erkenne erklärt example explain
favorite favourite feature fehler fehlt feierabend ferry festland finde first fit for from fruit
function funktion fähre für game games gefällt german gern gerne good grafikkarte
grafikkartenwechsel graphics great gut habe handy hobbies hobby how i ich ihr illustrated im in
ingredient injection insel is island ist it jump kabel kann ki kitchen klang kochen kurve kurven
käse küche lauter leise lesen level levels lieblingsgericht liebsten lied like love mag mainland
make malen malt man massepolster mean mein meine melt menu menü mir missing mit mobile model
modell models molding monitor more moulding music musik my nach nachmittag nice noodles nudeln
obst oder of ohne on or page painting parsley passt past pc picture praktisch prefer produce
pronounce pronunciation prüfen rainy ram reading recipe refrain rezept schmeckt schwankt schwarz
schön screen seite show sind size small softer song sound spell spiel spiele springen spritzguss
ssd stable stall steuere stimme stimmen summaries tense thank thanks that the this to tomaten
try two und unterschied use varies vergleich vergleichen verify vielen voice von wann war warum
was wasser water we weather website welche welchen welcher welches well wer what when which why
wie wir with without wo woran word work works wort would wäre würde you your zeichne zeichnen
zeigen zu zuerst zum zur zusammenfassung zutat zwischen übersetzt
`.trim().split(/\s+/));
const examplesZh = new Set([
  '怎样画出下班的感觉？','如何调整屏幕亮度？','注塑的英文是什么？','我喜欢这首歌的节奏。',
  '能把按钮放大吗？','怎样比较两个模型的回答？','我喜欢在周末画画。','番茄配什么香草好吃？',
  '游戏里怎么跳上船？','在手机上，你觉得还缺少什么功能？','如何核实回答？','我想画画。','你最喜欢哪种面条？'
]);
export function pilotText(p) {
  if(safeForAuto(p)) return true;
  if(p.language==='zh') return !p.title && examplesZh.has(p.body);
  const text = (p.title+' '+p.body).trim();
  if(text.length>180 || !/^[A-Za-zÄÖÜäöüß ,.?!-]+$/.test(text)) return false;
  const tokens=text.toLowerCase().split(/[ ,.?!-]+/).filter(Boolean);
  return tokens.length>0 && tokens.length<=24 && tokens.every(t=>glossary.has(t));
}
