(() => {
  const menu = document.querySelector('.nav-more');
  if (!menu) return;
  const nav = menu.closest('nav');
  const more = menu.querySelector('div');
  const music = nav.querySelector('[data-copy="musicNav"]');
  const projects = nav.querySelector('a[href="#welten"]');
  const learn = more.querySelector('[data-link-language="home-only"]');
  const narrow = matchMedia('(max-width:51rem)');

  // Move the existing links so bookmarks, translations and focus order agree.
  function fit() {
    const focused = document.activeElement;
    const wasInMenu = more.contains(focused);
    menu.open = false;
    if (narrow.matches) learn.after(projects, music);
    else menu.before(music, projects);
    // Keep keyboard focus usable when rotating or resizing with a menu link focused.
    if (wasInMenu || focused === music || focused === projects) {
      (more.contains(focused) ? menu.querySelector('summary') : focused).focus();
    }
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

