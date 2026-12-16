const assert = require('node:assert/strict');
const {once} = require('node:events');
const {readFileSync} = require('node:fs');
const {createServer} = require('node:http');
const {extname, join} = require('node:path');
const {chromium} = require('playwright-core');

const errors = [];
const allowed = /^\/(?:forum\/skizze\/(?:index\.html|draw\.mjs|draw\.css)|kings\.css|assets\/kings\/[\w-]+\.woff2?)$/;
const mime = {'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.woff':'font/woff','.woff2':'font/woff2'};
const server = createServer((req,res)=>{
  const path = new URL(req.url,'http://127.0.0.1').pathname;
  if (req.method !== 'GET' || !allowed.test(path)) {
    if (path !== '/favicon.ico' || req.method !== 'GET') errors.push(req.method+' '+path);
    return res.writeHead(404).end();
  }
  try {
    const bytes = readFileSync(join(__dirname,'..',path));
    res.writeHead(200,{'Content-Type':mime[extname(path)]}).end(bytes);
  } catch (e) { errors.push(e.message); res.writeHead(500).end(); }
});

async function draw(page,sheet) {
  await sheet.scrollIntoViewIfNeeded();
  const {x,y,width,height} = await sheet.boundingBox();
  await page.mouse.move(x+width*.2,y+height*.3);
  await page.mouse.down();
  await page.mouse.move(x+width*.8,y+height*.7,{steps:8});
  await page.mouse.up();
}

async function check(page) {
  const sheet = page.locator('canvas#sheet');
  await sheet.waitFor();
  await page.evaluate(() => {
    window.__decodeCalls = 0;
    const decode = window.createImageBitmap;
    window.createImageBitmap = (...args) => { window.__decodeCalls++; return decode(...args); };
  });
  const blank = () => sheet.evaluate(c => new Uint32Array(c.getContext('2d')
    .getImageData(0,0,c.width,c.height).data.buffer).every(pixel=>pixel===0xffffffff));
  const sample = () => sheet.evaluate(c=>Array.from(c.getContext('2d').getImageData(c.width*.4,c.height*.4,1,1).data));
  assert.ok(await blank());
  for (const id of ['#undo','#export']) assert.ok(await page.isDisabled(id));
  await draw(page,sheet);
  assert.ok(!await blank());
  await page.click('#undo');
  assert.ok(await blank());
  assert.ok(await page.isEnabled('#redo'));
  await page.click('#redo');
  assert.ok(!await blank());
  await page.keyboard.press('Control+z');
  assert.ok(await blank());
  await page.keyboard.press('Control+Shift+z');
  assert.ok(!await blank());
  await page.click('#undo');
  const pixels = () => sheet.evaluate(c => {
    const data = new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
    return data.reduce((n,value)=>n + (value !== 0xffffffff),0);
  });
  await page.selectOption('#weight','3');
  await draw(page,sheet);
  const fine = await pixels();
  assert.ok(fine > 0);
  assert.ok(await page.isDisabled('#redo'),'New stroke discards redo history');
  await page.selectOption('#weight','14');
  assert.equal(await pixels(),fine,'Changing weight must preserve previous marks');
  await page.click('#undo');
  await draw(page,sheet);
  assert.ok(await pixels() > fine * 2);
  await page.click('#undo');
  await page.selectOption('#weight','6');
  await page.click('#stylus');
  await draw(page,sheet);
  assert.ok(await blank(),'Stylus mode blocks mouse input');
  assert.equal(await page.getAttribute('#stylus','aria-pressed'),'true');
  await sheet.tap();
  assert.ok(await blank(),'Stylus mode blocks touch input');
  await page.click('#stylus');
  await sheet.tap();
  assert.ok(!await blank(),'Touch draws after leaving stylus mode');
  await page.click('#undo');
  await sheet.scrollIntoViewIfNeeded();
  const box = await sheet.boundingBox();
  await page.mouse.move(box.x+20,box.y+20);
  await page.mouse.down();
  await page.mouse.move(box.x+80,box.y+40);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.ok(await blank(),'A cancelled stroke must not be committed');
  assert.ok(await page.isEnabled('#redo'));
  await page.click('#ring');
  await sheet.click();
  assert.ok(await page.isVisible('#error'));
  assert.ok(await page.isDisabled('#undo'),'Tiny shape must not consume an undo step');
  assert.ok(await page.isEnabled('#redo'));
  await page.click('#pen');
  await sheet.click();
  assert.ok(!await blank(),'A single pen tap must draw a dot');
  await page.click('#undo');
  assert.ok(await blank());
  const rasters = await page.evaluate(()=>{
    const c=document.createElement('canvas');
    c.width=160; c.height=120;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#ff0000'; ctx.fillRect(0,0,c.width,c.height);
    return Object.fromEntries(['image/png','image/jpeg','image/webp']
      .map(type=>[type,c.toDataURL(type,.92).split(',')[1]]));
  });
  const upload = async (name,mimeType) => {
    await page.setInputFiles('#file',{name,mimeType,buffer:Buffer.from(rasters[mimeType],'base64')});
    await page.locator('#remove:enabled').waitFor();
    const pixel = await sample();
    assert.ok(pixel[0] > 200 && pixel[1] < 80 && pixel[2] < 80, name+' must render');
  };
  await upload('sample.png','image/png');
  await page.locator('#remove:enabled').waitFor();
  assert.deepEqual(await sample(),[255,0,0,255]);
  await page.setInputFiles('#file',{name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('bad image')});
  await page.locator('#error:visible').waitFor();
  assert.deepEqual(await sample(),[255,0,0,255],'A failed import preserves the photo');
  await page.click('#visibility');
  assert.ok(await blank());
  assert.ok(await page.isDisabled('#export'));
  await page.click('#visibility');
  assert.deepEqual(await sample(),[255,0,0,255]);
  await page.click('#arrow');
  await draw(page,sheet);
  await page.click('#visibility');
  assert.ok(!await blank(),'Hidden photo must leave visible annotations');
  assert.notDeepEqual(await sample(),[255,0,0,255]);
  assert.ok(await page.isEnabled('#export'));
  // Export while the photo is still in memory. Compare the decoded file against
  // a fresh rendering with the photo layer removed, including all edge pixels.
  const [inkOnly] = await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  const hiddenBytes = readFileSync(await inkOnly.path());
  await page.click('#visibility');
  assert.deepEqual(await sample(),[255,0,0,255]);
  await page.click('#remove');
  assert.ok(await sheet.evaluate(async (canvas,encoded)=>{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const decoded=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    try {
      if(decoded.width!==canvas.width || decoded.height!==canvas.height) return false;
      const copy=document.createElement('canvas');
      copy.width=decoded.width; copy.height=decoded.height;
      copy.getContext('2d').drawImage(decoded,0,0);
      const rgba=c=>new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
      const expected=rgba(canvas);
      return rgba(copy).every((value,i)=>value===expected[i]);
    } finally { decoded.close(); }
  },hiddenBytes.toString('base64')),'The hidden photo must not appear in the downloaded PNG');
  assert.ok(await page.isHidden('#visibility'));
  assert.ok(await page.isDisabled('#remove'));
  assert.notDeepEqual(await sample(),[255,0,0,255]);
  assert.ok(!await blank(),'Removing the photo must preserve the arrow');
  const [file] = await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  assert.match(file.suggestedFilename(),/\.png$/i);
  assert.equal(readFileSync(await file.path()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  await page.click('#undo');
  for (const [name,mimeType] of [['sample.jpg','image/jpeg'],['sample.webp','image/webp']]) {
    await upload(name,mimeType);
    await page.click('#remove');
  }
  await page.evaluate(({base64})=>{
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    const transfer=new DataTransfer();
    transfer.items.add(new File([bytes],'pasted.png',{type:'image/png'}));
    document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:transfer,bubbles:true,cancelable:true}));
  },{base64:rasters['image/png']});
  await page.locator('#remove:enabled').waitFor();
  assert.deepEqual(await sample(),[255,0,0,255]);
  await page.click('#remove');
  const decodes = await page.evaluate(()=>window.__decodeCalls);
  const tooLarge = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a0000000d49484452','hex').copy(tooLarge);
  tooLarge.writeUInt32BE(5000,16);
  tooLarge.writeUInt32BE(5000,20);
  await page.setInputFiles('#file',{name:'too-large.png',mimeType:'image/png',buffer:tooLarge});
  await page.locator('#error[role="alert"]:visible').waitFor();
  assert.equal(await page.evaluate(()=>window.__decodeCalls),decodes,'oversized pixel dimensions must fail before decoding');
  assert.ok(await page.isDisabled('#remove'));
  await page.setInputFiles('#file',{name:'wrong.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')});
  await page.locator('#error[role="alert"]:visible').waitFor();
  assert.ok((await page.textContent('#error')).trim());
  assert.ok(await page.isDisabled('#remove'));
  await page.click('#tag');
  await page.fill('#label','TTK');
  await sheet.click();
  assert.ok(!await blank());
  const oldLang = await page.inputValue('#lang');
  await page.selectOption('#lang',oldLang === 'zh' ? 'de' : 'zh');
  assert.equal(await page.inputValue('#label'),'TTK');
  assert.ok(!await blank());
  assert.ok((await page.getAttribute('#redo','aria-label')).trim());
  await page.selectOption('#lang',oldLang);
}

async function run() {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROME});
    const page = await browser.newPage({serviceWorkers:'block',hasTouch:true});
    page.setDefaultTimeout(7500);
    page.on('pageerror',e=>errors.push(e.message));
    await page.context().route('**/*',route=>{
      const req=route.request(), url=new URL(req.url());
      if (req.method()==='GET' && (url.origin===origin || url.protocol==='data:')) return route.continue();
      errors.push(req.method()+' '+url.origin);
      return route.abort();
    });
    for (const lang of ['de','en','zh']) for (const colorScheme of ['light','dark']) for (const width of [320,390,1440]) {
      await page.setViewportSize({width,height:844});
      await page.emulateMedia({colorScheme});
      await page.goto(origin+'/forum/skizze/index.html?lang='+lang);
      assert.ok((await page.getAttribute('html','lang')).startsWith(lang));
      const fits=async()=>assert.ok(await page.evaluate(async()=>{
        await document.fonts.ready;
        return document.documentElement.scrollWidth<=innerWidth;
      }),lang+' '+colorScheme+' '+width);
      await fits();
      await check(page);
      await fits();
      assert.deepEqual(errors,[]);
    }
    console.log('Sketch passed. 18 layouts, local drawing, undo/redo, line weight, stylus filtering, touch taps, Escape cancel, photo visibility, language swap, PNG/JPEG/WebP open, clipboard paste, pre-decode pixel limit, failed import, photo removal, hidden photo pixel comparison, PNG download and SVG rejection.');
  } finally { await browser?.close(); server.close(); }
}
run().catch(e=>{console.error(e,errors);process.exitCode=1;});

