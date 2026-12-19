// A single finding stays visible; tabs support pointer and keyboard navigation.
// Inactive panels use hidden="until-found", so find-in-page can still reach them.
(() => {
  'use strict';
  const tabs = [...document.querySelectorAll('.insight-tabs [role="tab"]')];
  const panelFor = tab => document.querySelector(`[role="tabpanel"][aria-labelledby="${tab.id}"]`);
  function selectTab(selected) {
    tabs.forEach(tab => {
      const active = tab === selected;
      const panel = panelFor(tab);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      // Browsers without until-found support treat this as plain hidden.
      panel.hidden = active ? false : 'until-found';
      if (active) panel.setAttribute('tabindex', '0');
      else panel.removeAttribute('tabindex');
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(tabs[next]);
      tabs[next].focus();
    });
    // Find-in-page reveals a matching panel; select its tab to keep the state consistent.
    panelFor(tab).addEventListener('beforematch', () => selectTab(tab));
  });
})();
