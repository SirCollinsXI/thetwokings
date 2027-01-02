// Each gallery owns its dialog and returns focus to the image that opened it.
export const full = photo => './' + photo.file + '.webp';
export const thumbnail = photo => photo.file.includes('/') ? './' + photo.file + '-klein.webp' : full(photo);

export function mountViewer(panel, content, photos, t, stamp, id) {
  const viewer = document.createElement('dialog');
  viewer.id = id;
  viewer.className = 'photo-viewer';
  viewer.setAttribute('aria-labelledby',id + '-caption');
  viewer.setAttribute('aria-describedby',id + '-info');
  viewer.innerHTML = `
    <div class="viewer-bar">
      <span data-position></span><span class="album-date"></span>
      <button type="button" data-close autofocus aria-label="${t(['Schließen','Close','关闭'])}">×</button>
    </div>
    <div class="viewer-stage"><img alt="" draggable="false"></div>
    <div class="viewer-controls">
      <button type="button" data-prev aria-label="${t(['Vorheriges Foto','Previous photo','上一张'])}">←</button>
      <span>${t(['Wischen oder Pfeile nutzen','Swipe or use arrows','左右滑动或使用箭头'])}</span>
      <button type="button" data-next aria-label="${t(['Nächstes Foto','Next photo','下一张'])}">→</button>
    </div>
    <div class="album-caption" aria-live="polite" aria-atomic="true">
      <h3 id="${id}-caption"></h3><p id="${id}-info"></p>
    </div>`;
  panel.after(viewer);
  const el = selector => viewer.querySelector(selector);
  const image = el('img');
  let position = 0;
  let opener;
  function show(index) {
    position = (index + photos.length) % photos.length;
    const photo = photos[position];
    const [title, description] = t(photo.text);
    image.alt = title;
    image.onerror = () => {
      image.onerror = null;
      if (thumbnail(photo) !== full(photo)) image.src = thumbnail(photo);
    };
    image.src = full(photo);
    el('[data-position]').textContent = (position + 1) + ' / ' + photos.length;
    el('.album-date').textContent = stamp(position, photo);
    el('h3').textContent = title;
    el('p').textContent = description;
    viewer.scrollTop = 0;
  }
  content.addEventListener('click', event => {
    const button = event.target.closest('[data-photo]');
    if (!button) return;
    opener = button;
    show(Number(button.dataset.photo));
    viewer.showModal();
  });
  el('[data-close]').onclick = () => viewer.close();
  el('[data-prev]').onclick = () => show(position - 1);
  el('[data-next]').onclick = () => show(position + 1);
  viewer.onclose = () => {
    if (opener?.isConnected) opener.focus({preventScroll:true});
  };
  viewer.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(position + (event.key === 'ArrowRight' ? 1 : -1));
    }
  };

  // Leave vertical scrolling, pinch zoom and small taps to the browser.
  const stage = el('.viewer-stage');
  let start;
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { start = null; });
  stage.addEventListener('touchend', event => {
    const from = start;
    start = null;
    if (!from || event.touches.length || event.changedTouches.length !== 1) return;
    const to = event.changedTouches[0];
    const dx = to.clientX - from.clientX;
    const dy = to.clientY - from.clientY;
    if (to.identifier === from.identifier && Math.abs(dx) >= 44 && Math.abs(dx) > 1.4 * Math.abs(dy)) {
      show(position + (dx < 0 ? 1 : -1));
    }
  }, {passive:true});
}
