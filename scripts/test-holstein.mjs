// Run from the repository root with Node.js. No network or browser required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const html = readFileSync(new URL("../wilde-blutlinien/index.html", import.meta.url), "utf8");
assert.doesNotMatch(html.replace('<script src="herd.js"></script>',""), /\uFFFD|<script[^>]+src=|\b(?:fetch|localStorage|sessionStorage)\b/);
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]);
assert.equal(scripts.length, 2);
assert.match(html, /<script src="herd\.js"><\/script>/);
scripts[0] = readFileSync(new URL("../wilde-blutlinien/herd.js", import.meta.url), "utf8");
assert.doesNotMatch(scripts[0], /\uFFFD|\b(?:fetch|localStorage|sessionStorage)\b/);
const model = createContext({});
const {start, mate, predict, bull, traits, scoresFor} = runInContext(
  scripts[0] + "\n;({start, mate, predict, bull, traits, scoresFor})", model
);
assert.deepEqual(Array.from(start().scores), [84,84,72,78]);
const ideals = traits.map(([,a,b]) => [a[1],b[1]]);
assert.deepEqual(Array.from(scoresFor(ideals)), [90,90,90,90]);
ideals[2][0]++;
assert.deepEqual(Array.from(scoresFor(ideals)), [90,90,87,90]);
ideals[2][0]-=2;
assert.deepEqual(Array.from(scoresFor(ideals)), [90,90,87,90]);

// Exhaust every three-generation line in both seasons.
for (const season of [1,2]) {
  let wins = 0;
  for (let route=0; route<64; route++) {
    let cow = start();
    for (let g=0; g<3; g++) {
      const sire = bull(g, (route >> (2*g)) & 3);
      const old = JSON.stringify(cow);
      const calf = mate(cow,sire,season);
      assert.equal(JSON.stringify(cow),old);
      assert.deepEqual(mate(cow,sire,season),calf);
      assert.equal(calf.mother,cow.name);
      assert.equal(calf.sire.name,sire.name);
      assert.equal(calf.generation,g+1);
      const estimate = predict(cow,sire);
      for (let i=0; i<4; i++) {
        assert.equal(estimate[i],Math.round((cow.genes[i]+sire.genes[i])/2));
        assert.ok(Math.abs(calf.genes[i]-estimate[i])<=1+(100-sire.confidence)/10);
        assert.equal(calf.features[i].length,2);
        let loss=0;
        calf.features[i].forEach((value,j)=>{
          assert.ok(Number.isInteger(value) && value>=1 && value<=9);
          loss += Math.abs(value-traits[i][j+1][1]);
        });
        assert.equal(calf.scores[i],90-3*loss);
      }
      cow = calf;
    }
    assert.throws(()=>mate(cow,bull(0,0),season),/Runde beendet/);
    if(Math.min(...cow.scores)>=84) wins++;
  }
  assert.equal(wins,season===1?10:3);
  console.log("Season %d: %d / 64 winning routes",season,wins);
}

// Controller smoke test using only a minimal DOM stub. No browser claims.
const elements = new Map();
const choices = Object.fromEntries(["index","judge"].map(key=>[
  "[data-"+key+"]", Array.from({length:4},(_,i)=>({dataset:{[key]:i}, setAttribute(){}}))
]));
function get(id) {
  if(!elements.has(id)) elements.set(id,{
    innerHTML:"", focus(){}, showModal(){}, close(){},
    getBoundingClientRect:()=>({top:0}),
    querySelectorAll: selector => choices[selector],
    querySelector: get
  });
  return elements.get(id);
}
const ui = createContext({document:{getElementById:get}});
for(const source of scripts) runInContext(source,ui);
function play(route,guesses) {
  route.forEach((sire,i)=>{
    choices["[data-index]"][sire].onclick();
    get("pair").onclick();
    assert.match(get("task").innerHTML,/Wo fehlt am meisten/);
    assert.doesNotMatch(get("profile").innerHTML,/class="stat"/);
    choices["[data-judge]"][guesses[i]].onclick();
    assert.match(get("profile").innerHTML,/class="stat"/);
    if(i<2) get("next").onclick();
  });
}
play([2,1,3],[1,3,2]);
assert.match(get("task").innerHTML,/Zuchtziel erreicht!/);
assert.match(get("task").innerHTML,/3 von 3 Tipps richtig/);
get("book").onclick();
assert.equal((get("article").innerHTML.match(/<section>/g)||[]).length,4);
get("close").onclick();
get("retry").onclick();
play([2,1,3],[0,0,1]);
assert.match(get("task").innerHTML,/Zuchtziel erreicht!/);
assert.match(get("task").innerHTML,/0 von 3 Tipps richtig/);
get("retry").onclick();
play([0,0,0],[1,3,2]);
assert.match(get("task").innerHTML,/Zuchtziel verfehlt/);
get("next").onclick();
assert.match(get("task").innerHTML,/Saison 2/);
get("pair").onclick();
get("restart").onclick();
get("confirm").onclick();
assert.match(get("task").innerHTML,/Saison 2 .*Anpaarung 1 von 3/);
get("book").onclick();
assert.equal((get("article").innerHTML.match(/<section>/g)||[]).length,1);
console.log("PASS: model, pedigree, assessment, replay, loss, season switch, restart");
