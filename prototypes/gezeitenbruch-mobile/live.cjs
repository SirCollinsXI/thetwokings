'use strict';
// Read-only comparison; never execute remote code or follow redirects.
const { readFileSync }=require('node:fs');
const { setTimeout:sleep }=require('node:timers/promises');
const assert=require('node:assert/strict');
const path=require('node:path');
const base='https://thetwokings.de/prototypes/gezeitenbruch-mobile/';
function matches(actual,expected){
  if(actual.equals(expected))return true;
  const clean=actual.toString('utf8').replace(/<script\b[^>]*\bsrc="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js(?:\/[^"]*)?"[^>]*>\s*<\/script>\r?\n?/i,'');
  return clean.trimEnd()===expected.toString('utf8').trimEnd();
}
async function checkPage(name){
  const address=base+name.replace(/\.html$/,'');
  const expected=readFileSync(path.join(__dirname,name));
  const deadline=Date.now()+240000;
  do{
    try{
      const response=await fetch(address,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(response.status!==200)throw Error('HTTP '+response.status);
      const body=Buffer.from(await response.arrayBuffer());
      if(name.endsWith('.html')?!matches(body,expected):!body.equals(expected))throw Error(name+' differs');
      console.log('PASS',address,'matches checked-out game');
      return;
    }catch(error){console.log('Waiting for current deployment:',error.message)}
    if(Date.now()>=deadline)break;
    await sleep(Math.min(12000,deadline-Date.now()));
  }while(true);
  throw Error('Live version not confirmed');
}
if(process.argv.includes('--self-test')){
  const b=Buffer.from('<html>game</html>');
  assert.ok(matches(b,b));
  assert.ok(matches(Buffer.from('<html>game<script src="https://static.cloudflareinsights.com/beacon.min.js"></script></html>'),b));
  assert.ok(!matches(Buffer.from('<html>old</html>'),b));
  assert.ok(!matches(Buffer.from('<html>game<script src="https://example.com/other.js"></script></html>'),b));
  console.log('PASS: live comparison self-test');
}else Promise.all(['Gezeitenbruch.html','Franken.html','Reisepost.html','reise.js',
 'pete.webp','ankunft.webp','bergpost.webp',
 'motor3d/terrain.html','motor3d/thann.js','motor3d/thann.pck','motor3d/thann-4.8.bin',
 'VFR.html','vfr-audio.js','vfr-last.mp3','vfr-pass.mp3','vfr-core.js','vfr-road.js','vfr-scenery.js','vfr-league.js','vfr-game.js','vfr-pit.js','vfr-apex.js',
 'Alpen.html','alpen-course.js','alpen-game.js','brenner.js','brenner-cool.mp3','brenner-funk.mp3','brenner-werner.mp3',
 'Italia.html','italia-kulisse.js','italia-spiel.js'].map(checkPage)).catch(error=>{console.error(error.message);process.exitCode=1});
