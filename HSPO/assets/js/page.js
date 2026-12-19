// Theme preference and the floating table of contents work independently of charts.
(() => {
  'use strict';
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeColors = [...document.querySelectorAll('meta[name="theme-color"]')];
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const colors = { light: '#f6f7f2', dark: '#111411' };
  const validTheme = value => (value === 'light' || value === 'dark' ? value : null);
  // A null theme follows the system; CSS reads the <meta> to resolve colors and the toggle label.
  function applyTheme(theme) {
    schemeMeta.content = theme ?? 'light dark';
    themeColors.forEach(meta => {
      meta.content = colors[theme ?? (meta.media.includes('dark') ? 'dark' : 'light')];
    });
  }
  toggle.addEventListener('click', () => {
    const system = systemDark.matches ? 'dark' : 'light';
    const rendered = validTheme(schemeMeta.content) ?? system;
    const target = rendered === 'dark' ? 'light' : 'dark';
    // Choosing the system scheme again clears the override, so later system changes apply.
    const stored = target === system ? null : target;
    try {
      if (stored) localStorage.setItem('hspo-theme', stored);
      else localStorage.removeItem('hspo-theme');
    } catch { /* The theme still changes for this visit. */ }
    applyTheme(stored);
  });
  addEventListener('storage', event => {
    if (event.key === 'hspo-theme' || event.key === null) applyTheme(validTheme(event.newValue));
  });

  const navigation = document.getElementById('page-nav');
  const contents = document.getElementById('toc-toggle');
  const links = [...navigation.querySelectorAll('nav a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const progress = document.getElementById('reading-progress');
  const scrollDriven = CSS.supports('animation-timeline: scroll()');
  function closeContents() {
    navigation.dataset.open = 'false';
    contents.setAttribute('aria-expanded', 'false');
  }
  contents.addEventListener('click', () => {
    const open = contents.getAttribute('aria-expanded') !== 'true';
    navigation.dataset.open = String(open);
    contents.setAttribute('aria-expanded', String(open));
  });
  links.forEach(link => link.addEventListener('click', closeContents));
  document.addEventListener('click', event => {
    if (!navigation.contains(event.target)) closeContents();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.dataset.open === 'true') {
      closeContents();
      contents.focus();
    }
  });

  let scheduled = false;
  function updateReadingPosition() {
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= Math.min(240, innerHeight * .3)) current = index;
    });
    const distance = root.scrollHeight - innerHeight;
    if (distance > 0 && scrollY >= distance - 2) current = sections.length - 1;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    // Browsers with scroll-driven animations draw the bar in CSS.
    if (!scrollDriven) progress.style.transform = `scaleX(${distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0})`;
    scheduled = false;
  }
  function scheduleUpdate() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateReadingPosition);
    }
  }
  addEventListener('scroll', scheduleUpdate, { passive: true });
  addEventListener('resize', scheduleUpdate);
  addEventListener('load', scheduleUpdate);
  updateReadingPosition();
})();
