const traits = [
  ["Milchtyp", ["Rippenwölbung",7], ["Halslänge",7]],
  ["Körper", ["Körpertiefe",7], ["Brustbreite",7]],
  ["Fundament", ["Hinterbeinwinkel",5], ["Klauenwinkel",6]],
  ["Euter", ["Eutertiefe",6], ["Vordereuteransatz",8]]
];
const sires = [
  ["Nord", "Milchtyp", 90, [134,111,104,101]],
  ["Klint","Körper", 80, [105,136,104,107]],
  ["Deich","Fundament", 90, [110,101,135,106]],
  ["Flut","Euter", 70, [106,107,103,140]]
];
const names = ["Alma", "Birke", "Cleo", "Düne"];
const goal = 84;
const limit = 3;
function bull(generation, index) {
  const [name, focus, confidence, genes] = sires[index];
  return {name: name+" "+["I","II","III"][generation], focus, confidence, genes, index};
}
function observe(genes, noise) {
  return genes.map((gene, i) => traits[i].slice(1).map(([,ideal], j) => {
    const sign = i === 2 && j === 0 ? 1 : -1;
    const value = ideal + sign * Math.round((120-gene+noise()) / (j ? 9 : 8));
    return Math.min(9, Math.max(1,value));
  }));
}
function scoresFor(features) {
  return features.map((pair,i) => 90 - pair.reduce((loss,n,j) => loss + 3*Math.abs(n-traits[i][j+1][1]),0));
}
function start() {
  const genes = [115,114,97,102];
  const features = observe(genes,()=>0);
  return {name:names[0], generation:0, genes, features, scores:scoresFor(features)};
}
function predict(dam, sire) {
  return dam.genes.map((n,i)=> Math.round((n+sire.genes[i])/2));
}
function mate(dam,sire,season=1) {
  const generation = dam.generation+1;
  if (generation>limit) throw new RangeError("Runde beendet");
  // Same conditions on replay allow comparisons between selection strategies.
  let seed = 121475 * season + 17549 * generation;
  function vary(range) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed/4294967296)*(range*2+1)) - range;
  }
  const spread = 1 + (100-sire.confidence)/10;
  const genes = predict(dam,sire).map(v=>v+vary(spread));
  const features = observe(genes,()=>vary(3));
  return {name:names[generation], generation, mother:dam.name, sire, genes, features, scores:scoresFor(features)};
}
