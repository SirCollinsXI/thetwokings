'use strict';
// Read-only comparison; never execute remote code or follow redirects.
const { readFileSync }=require('node:fs');
const { setTimeout:sleep }=require('node:timers/promises');
const assert=require('node:assert/strict');
const path=require('node:path');
const address='https://thetwokings.de/prototypes/gezeitenbruch-mobile/Gezeitenbruch';
function matches(actual,expected){
  if(actual.equals(expected))return true;
  const clean=actual.toString('utf8').replace(/<script\b[^>]*\bsrc="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js(?:\/[^"]*)?"[^>]*>\s*<\/script>\r?\n?/i,'');
  return clean.trimEnd()===expected.toString('utf8').trimEnd();
}
async function main(){
  const expected=readFileSync(path.join(__dirname,'Gezeitenbruch.html'));
  const deadline=Date.now()+240000;
  do{
    try{
      const response=await fetch(address,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(response.status!==200)throw Error('HTTP '+response.status);
      if(!matches(Buffer.from(await response.arrayBuffer()),expected))throw Error('HTML differs');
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
}else main().catch(error=>{console.error(error.message);process.exitCode=1});
