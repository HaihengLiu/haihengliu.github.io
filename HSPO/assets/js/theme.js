// Apply the saved preference before styles load to avoid a flash of the other theme.
(() => {
  let theme = 'dark';
  try {
    const saved = localStorage.getItem('hspo-theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch {
    // Theme switching also works when browser storage is unavailable.
  }
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme === 'light' ? 'only light' : 'dark';
  document.querySelector('meta[name="color-scheme"]').content = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#111411' : '#f6f7f2';
})();
