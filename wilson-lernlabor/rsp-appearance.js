(() => {
  const preference = 'ttk-home-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');

  function syncAppearance() {
    let choice;
    try {
      choice = localStorage.getItem(preference);
    } catch {
      // A denied storage read only removes the site preference.
    }
    document.documentElement.dataset.theme = choice === 'light' || choice === 'dark'
      ? choice : system.matches ? 'dark' : 'light';
  }

  syncAppearance();
  system.addEventListener('change', syncAppearance);
  window.addEventListener('pageshow', syncAppearance);
  window.addEventListener('storage', event => {
    if (event.key === preference || event.key === null) syncAppearance();
  });
})();
