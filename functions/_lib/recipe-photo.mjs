// Input is a 4:3 canvas export, never a general purpose image or a file URL.
// Only accept one 8-bit, three-component baseline JPEG scan. Rebuild without
// APP (including EXIF/GPS, thumbnails, ICC and XMP) or comment segments.
export const maxPhotoBytes = 180000;

export function normalizePhoto(photo) {
  if (!photo || photo.consent !== true || Object.keys(photo).length !== 2 ||
      typeof photo.jpeg !== 'string' || photo.jpeg.length > maxPhotoBytes * 4 / 3) return null;
  try {
    const raw = atob(photo.jpeg);
    if (btoa(raw) !== photo.jpeg || raw.length < 100 || raw.length > maxPhotoBytes) return null;
    const byte = i => raw.charCodeAt(i);
    const word = i => byte(i) * 256 + byte(i + 1);
    if (word(0) !== 0xffd8) return null;
    const output = [raw.slice(0,2)];
    const quant = new Set(), codes = new Set();
    let frame = null;
    let pos = 2;
    for (let count = 0; count < 48 && pos < raw.length; count++) {
      const start = pos, marker = byte(pos + 1);
      if (byte(pos) !== 255) return null;
      const length = word(pos + 2), end = pos + 2 + length;
      if (!(length >= 2 && end <= raw.length)) return null;
      let p = pos + 4;
      pos = end;
      if (marker === 0xfe || (marker >= 0xe0 && marker <= 0xef)) continue;
      if (marker === 0xdb) {
        if (p === end) return null;
        while (p < end) {
          const key = byte(p++);
          if (key > 3 || quant.has(key) || p + 64 > end) return null;
          quant.add(key);
          for (let n = 0; n < 64; n++) if (!byte(p++)) return null;
        }
      } else if (marker === 0xc4) {
        if (p === end) return null;
        while (p < end) {
          const key = byte(p++);
          if ((key & 0xec) || codes.has(key) || p + 16 > end) return null;
          let symbols = 0, free = 1;
          for (let n = 0; n < 16; n++) {
            const size = byte(p++);
            free = free * 2 - size;
            if (free < 1) return null;
            symbols += size;
          }
          if (!symbols || symbols > 256 || p + symbols > end) return null;
          for (let i = 0; i < symbols; i++) {
            const symbol = byte(p++);
            if (key < 16 ? symbol > 11 : (symbol & 15) > 10) return null;
          }
          codes.add(key);
        }
      } else if (marker === 0xc0) {
        if (frame || length !== 17 || byte(p) !== 8 || word(p+1) !== 720 ||
            word(p+3) !== 960 || byte(p+5) !== 3) return null;
        frame = new Map();
        for (p += 6; p < end; p += 3) {
          const id = byte(p);
          if (id < 1 || id > 3 || frame.has(id) || ![0x11,0x21,0x12,0x22].includes(byte(p+1))) return null;
          frame.set(id,byte(p+2));
        }
      } else if (marker === 0xda) {
        if (!frame || length !== 12 || byte(p++) !== 3) return null;
        for (let i = 0; i < 3; i++) {
          const id = byte(p++), tables = byte(p++);
          if (!quant.has(frame.get(id)) || !frame.delete(id) || !codes.has(tables >> 4) ||
              !codes.has(16 + (tables & 15))) return null;
        }
        if (byte(p) !== 0 || byte(p+1) !== 63 || byte(p+2) !== 0) return null;
        // A single scan may contain escaped FF bytes only. No extra scans,
        // nested metadata, early EOI, truncation or arbitrary trailing payload.
        let i = end;
        while ((i = raw.indexOf('\xff',i)) >= 0) {
          if (byte(i+1) === 0) { i += 2; continue; }
          if (byte(i+1) !== 0xd9 || i !== raw.length-2 || i-end < 1000) return null;
          output.push(raw.slice(start));
          return btoa(output.join(''));
        }
        return null;
      } else return null;
      output.push(raw.slice(start,end));
    }
  } catch { return null; }
  return null;
}

export function jpegResponse(encoded) {
  const raw = atob(encoded);
  const bytes = new Uint8Array(raw.length);
  for (let i=0; i<raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Response(bytes, {headers:{
    'Content-Type':'image/jpeg', 'Content-Length':String(bytes.length),
    'X-Content-Type-Options':'nosniff', 'Cache-Control':'private, no-store',
    'Content-Security-Policy':"default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy':'same-origin',
    'X-Robots-Tag':'noindex, nofollow, noarchive'
  }});
}
