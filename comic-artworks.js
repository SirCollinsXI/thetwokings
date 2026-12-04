(() => {
  'use strict';
  const works = window.TTK_COMIC_ARTWORKS || [];
  const preview = document.getElementById('art-entry-preview');
  function artworkImage(work, lazy) {
    const img = document.createElement('img');
    img.src = work.thumb || work.src;
    img.width = work.width;
    img.height = work.height;
    img.loading = lazy ? 'lazy' : 'eager';
    img.decoding = 'async';
    return img;
  }
  if (preview) {
    if (works.length) {
      const img = artworkImage(works[0], true);
      img.alt = '';
      preview.append(img);
    }
    return;
  }

  const grid = document.getElementById('art-grid');
  if (!grid) return;
  if (!works.length) {
    document.getElementById('art-load-error').hidden = false;
    return;
  }
  const viewer = document.getElementById('art-viewer');
  const fullImage = document.getElementById('art-view-image');
  const prev = document.getElementById('art-prev');
  const next = document.getElementById('art-next');
  const close = document.getElementById('art-close');
  const cards = [];
  let activeIndex = -1;
  let opener = null;

  function language() {
    return document.documentElement.lang.split('-')[0];
  }
  function displayViewer(index) {
    activeIndex = index;
    const work = works[index];
    const lang = language();
    document.getElementById('art-view-title').textContent = work.title[lang];
    document.getElementById('art-view-caption').textContent = work.caption[lang];
    fullImage.src = work.src;
    fullImage.alt = work.alt[lang];
    fullImage.width = work.width;
    fullImage.height = work.height;
    document.getElementById('art-original').href = work.src;
    prev.disabled = index === 0;
    next.disabled = index === works.length - 1;
    prev.parentElement.hidden = works.length < 2;
    if (!viewer.open) viewer.showModal();
  }
  function syncViewer() {
    const index = works.findIndex(work => location.hash === '#' + encodeURIComponent(work.id));
    if (index >= 0) displayViewer(index);
    else if (viewer.open) {
      const returnLink = opener || cards[activeIndex]?.card;
      viewer.close();
      activeIndex = -1;
      if (returnLink) returnLink.focus({preventScroll: Boolean(opener)});
      opener = null;
    }
  }
  function select(index, push) {
    if (index < 0 || index >= works.length) return;
    if (push) history.pushState({openedArtwork: true}, '', '#' + encodeURIComponent(works[index].id));
    else history.replaceState(history.state, '', '#' + encodeURIComponent(works[index].id));
    displayViewer(index);
  }
  function dismiss() {
    if (history.state?.openedArtwork) history.back();
    else {
      history.replaceState(history.state, '', location.pathname + location.search);
      syncViewer();
    }
  }

  for (const [index, work] of works.entries()) {
    const item = document.createElement('li');
    const card = document.createElement('a');
    card.className = 'art-card';
    card.href = viewer.showModal ? '#' + encodeURIComponent(work.id) : work.src;
    if (viewer.showModal) card.setAttribute('aria-haspopup', 'dialog');
    const frame = document.createElement('span');
    frame.className = 'art-frame';
    const img = artworkImage(work, index > 1);
    const title = document.createElement('h2');
    const caption = document.createElement('p');
    title.id = 'art-title-' + index;
    card.setAttribute('aria-labelledby', title.id);
    frame.append(img);
    card.append(frame, title);
    card.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0 || !viewer.showModal) return;
      event.preventDefault();
      opener = card;
      select(index, true);
    });
    item.append(card, caption);
    grid.append(item);
    cards.push({card, title, caption, img, work});
  }
  function localize() {
    const lang = language();
    for (const {title, caption, img, work} of cards) {
      title.textContent = work.title[lang];
      caption.textContent = work.caption[lang];
      img.alt = work.alt[lang];
    }
    if (activeIndex >= 0) displayViewer(activeIndex);
  }
  close.addEventListener('click', dismiss);
  viewer.addEventListener('cancel', event => {event.preventDefault(); dismiss();});
  prev.addEventListener('click', () => select(activeIndex - 1, false));
  next.addEventListener('click', () => select(activeIndex + 1, false));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(activeIndex + (event.key === 'ArrowLeft' ? -1 : 1), false);
    }
  });
  localize();
  new MutationObserver(localize).observe(document.documentElement, {attributeFilter: ['lang']});
  if (viewer.showModal) {
    syncViewer();
    window.addEventListener('hashchange', syncViewer);
    window.addEventListener('popstate', syncViewer);
  }
})();
