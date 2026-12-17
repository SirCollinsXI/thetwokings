// Keep the original file on this device. Only pixels drawn onto a fresh canvas
// are eligible for submission. Bounds are checked before and after decoding.
const maxBytes = 12 * 1024 * 1024;
const maxPixels = 26_000_000;
const maxJpeg = 180000;
const validSize = (w,h) => w > 0 && h > 0 && w <= 8192 && h <= 8192 && w*h <= maxPixels;

function fitsImage(file, data) {
  const view = new DataView(data);
  const bytes = new Uint8Array(data);
  const tag = (pos,len=4) => String.fromCharCode(...bytes.subarray(pos,pos+len));
  if (file.type === 'image/png' && tag(0,8) === '\x89PNG\r\n\x1a\n' && tag(12) === 'IHDR') {
    if (!validSize(view.getUint32(16),view.getUint32(20))) return false;
    for (let at=8; at+12<=bytes.length; at+=12+view.getUint32(at)) {
      if (tag(at+4) === 'acTL') return false;
      if (tag(at+4) === 'IDAT') return true;
    }
  }
  if (file.type === 'image/jpeg' && view.getUint16(0) === 0xffd8) {
    for (let at=2; at+4<=bytes.length;) {
      if (bytes[at++] !== 0xff) return false;
      while (bytes[at] === 0xff) at++;
      const marker = bytes[at++];
      if (marker === 0xda || marker === 0xd9) return false;
      const length = view.getUint16(at);
      if (length < 2 || at+length > bytes.length) return false;
      if (marker >= 0xc0 && marker <= 0xc3)
        return length >= 8 && validSize(view.getUint16(at+5),view.getUint16(at+3));
      at += length;
    }
  }
  if (file.type === 'image/webp' && tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    for (let at=12; at+8<=bytes.length;) {
      const size = view.getUint32(at+4,true), start = at+8;
      if (start+size > bytes.length) return false;
      const chunk = tag(at);
      if (chunk === 'VP8X') {
        if (size !== 10 || bytes[start] & 2) return false;
        const w = 1 + (view.getUint32(start+4,true) & 0xffffff);
        const h = 1 + (view.getUint32(start+6,true) >>> 8);
        if (!validSize(w,h)) return false;
      }
      if (chunk === 'VP8L' && size >= 5 && bytes[start] === 0x2f) {
        const bits = view.getUint32(start+1,true);
        return validSize(1+(bits&0x3fff),1+((bits>>>14)&0x3fff));
      }
      if (chunk === 'VP8 ' && size >= 10 && tag(start+3,3) === '\x9d\x01\x2a')
        return validSize(view.getUint16(start+6,true)&0x3fff,view.getUint16(start+8,true)&0x3fff);
      at = start + size + (size & 1);
    }
  }
  return false;
}

export function recipePhoto(t) {
  const $ = id => document.getElementById(id);
  const controls = $('photo-controls'), input = $('recipe-file'), remove = $('photo-remove');
  const consent = $('photo-consent'), status = $('photo-status'), canvas = $('photo-preview');
  const zoom = $('photo-zoom'), x = $('photo-x'), y = $('photo-y');
  let generation = 0, source = null, encoded = null;

  function reset() {
    generation++;
    input.value = '';
    input.disabled = false;
    consent.checked = consent.required = false;
    $('photo-editor').hidden = remove.hidden = true;
    $('photo-choose').textContent = t('photoChoose');
    status.textContent = '';
    zoom.value = '100';
    x.value = y.value = '50';
    encoded = null;
    if (source) {
      source.width = source.height = 0;
      source = null;
      canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    }
  }
  function draw() {
    if (!source) return;
    encoded = null;
    consent.checked = false;
    const w = canvas.width, h = canvas.height;
    const scale = Math.max(w/source.width,h/source.height) * zoom.valueAsNumber/100;
    const dx = Math.max(0,source.width-w/scale), dy = Math.max(0,source.height-h/scale);
    x.disabled = dx < 1;
    y.disabled = dy < 1;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source,dx*x.valueAsNumber/100,dy*y.valueAsNumber/100,w/scale,h/scale,0,0,w,h);
  }

  input.addEventListener('change',async () => {
    const file = input.files[0];
    if (!file) return;
    reset();
    const ticket = generation;
    input.disabled = true;
    remove.hidden = false;
    status.textContent = t('photoLoading');
    let bitmap;
    try {
      if (!file.size || file.size > maxBytes || !fitsImage(file,await file.arrayBuffer())) throw Error();
      if (ticket !== generation) return;
      bitmap = await createImageBitmap(file);
      if (ticket !== generation) return;
      if (!validSize(bitmap.width,bitmap.height)) throw Error();
      // Retain a smaller, orientation-correct working copy for the crop controls.
      const k = Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
      source = document.createElement('canvas');
      source.width = Math.max(1,Math.round(bitmap.width*k));
      source.height = Math.max(1,Math.round(bitmap.height*k));
      const ctx = source.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,source.width,source.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap,0,0,source.width,source.height);
      draw();
      $('photo-choose').textContent = t('photoChange');
      consent.required = true;
      $('photo-editor').hidden = false;
      status.textContent = '';
    } catch {
      if (ticket === generation) {
        source = null;
        status.textContent = t('photoInvalid');
      }
    } finally {
      bitmap?.close();
      if (ticket === generation) input.disabled = false;
    }
  });
  for (const range of [zoom,x,y]) range.addEventListener('input',draw);
  remove.addEventListener('click',() => {
    reset();
    input.focus({preventScroll:true});
  });

  function attachment() {
    if (controls.hidden || remove.hidden) return;
    // Do not silently drop a photo when its local preparation is incomplete.
    if (!source || status.textContent) {
      status.focus();
      throw Error();
    }
    if (!consent.checked) {
      consent.focus();
      throw Error();
    }
    if (!encoded) {
      for (const quality of [.88,.78,.66,.54,.42,.3]) {
        const url = canvas.toDataURL('image/jpeg',quality);
        if (!url.startsWith('data:image/jpeg;base64,')) break;
        const payload = url.slice(url.indexOf(',')+1);
        if (payload && payload.length <= maxJpeg*4/3) {
          encoded = payload;
          break;
        }
      }
    }
    if (!encoded) throw Error();
    return {jpeg:encoded,consent:true};
  }
  return {
    reset,
    attachment,
    show(active) {
      if (!active) reset();
      controls.disabled = controls.hidden = !active;
    },
    busy(value) { controls.disabled = value || controls.hidden; }
  };
}
