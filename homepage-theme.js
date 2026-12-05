(() => {
  const storageKey = 'ttk-home-theme';
  const palette = document.getElementById('home-dark-palette');
  const media = { light: 'not all', dark: 'all', system: '(prefers-color-scheme: dark)' };
  let mode = 'system';
  let picker;

  function apply(value) {
    mode = value === 'dark' || value === 'light' ? value : 'system';
    palette.media = media[mode];
    if (picker) picker.value = mode;
  }

  try {
    apply(localStorage.getItem(storageKey));
  } catch {
    // The stylesheet's media query already follows the device preference.
  }

  document.addEventListener('DOMContentLoaded', () => {
    picker = document.getElementById('home-theme');
    picker.value = mode;
    picker.parentElement.hidden = false;
    picker.addEventListener('change', () => {
      apply(picker.value);
      try {
        if (mode === 'system') localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, mode);
      } catch {
        // The current page still uses the selected appearance.
      }
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) apply(event.newValue);
  });
})();
