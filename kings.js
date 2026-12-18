(() => {
  const menu = document.querySelector('.nav-more');
  if (!menu) return;
  const nav = menu.closest('nav');
  const more = menu.querySelector('div');
  const lab = nav.querySelector('[data-copy="labNav"]');
  const music = nav.querySelector('[data-copy="musicNav"]');
  const learn = nav.querySelector('[data-link-language="home-only"]');
  const narrow = matchMedia('(max-width:51rem)');

  // Move the existing links so bookmarks, translations and focus order agree.
  function fit() {
    menu.open = false;
    if (narrow.matches) {
      more.prepend(learn, music);
      const dev = more.querySelector('[data-copy="developmentLabel"]');
      if (dev) more.prepend(dev);
    }
    else menu.before(music, lab, learn);
    nav.classList.add('nav-ready');
  }
  fit();
  narrow.addEventListener('change',fit);
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click',event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('focusin',event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
})();

