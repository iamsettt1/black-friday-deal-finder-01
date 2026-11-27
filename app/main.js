// DealBeacon's wiring: routes, the filter bar, and rendering.
// Routes:  #/            the deal list (filters live in the query string)
//          #/best        the same list, new lows and biggest cuts first
//          #/deal/<id>   one deal, with its cross-store comparison
//          #/compare     every product listed at more than one store
//          #/about       how every deal was checked
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { CHECKED_LABEL, deals } from './data.js';
import {
  CATEGORIES,
  STORES,
  SORTS,
  applyFilters,
  defaultFilters,
  filtersFromUrl,
  filtersToUrl,
  multiStoreGroups,
  totals,
} from './filters.js';
import { aboutPage, comparePage, dealDetail, dealGrid, escape, missing, usd } from './views.js';

const app = document.getElementById('app');

function option(value, label, current) {
  return `<option value="${escape(value)}"${value === current ? ' selected' : ''}>${escape(label)}</option>`;
}

function controlsHtml(f, count) {
  const cats = ['all', ...CATEGORIES].map((c) => option(c, c === 'all' ? 'All categories' : c, f.category)).join('');
  const stores = ['all', ...STORES].map((s) => option(s, s === 'all' ? 'All stores' : s, f.store)).join('');
  const mins = [0, 20, 30, 40, 50].map((m) => option(String(m), m === 0 ? 'Any discount' : `${m}% off or more`, String(f.minOff))).join('');
  const sorts = Object.entries(SORTS).map(([v, l]) => option(v, l, f.sort)).join('');
  return `<div class="controls" role="search">
  <label>Search deals <input type="search" id="q" value="${escape(f.q)}" placeholder="TV, AirPods, Dyson…" autocomplete="off"></label>
  <label>Category <select id="category">${cats}</select></label>
  <label>Store <select id="store">${stores}</select></label>
  <label>Discount <select id="minOff">${mins}</select></label>
  <label>Sort by <select id="sort">${sorts}</select></label>
  <button class="reset-btn" id="reset" type="button">Reset</button>
  <span class="result-count" id="count">${count} deal${count === 1 ? '' : 's'}</span>
</div>`;
}

function heroHtml(bestOnly) {
  const t = totals(deals);
  return `<section class="hero">
  <h1>Black Friday 2026: ${t.deals} real deals, checked today</h1>
  <p class="checked-line">Prices checked ${escape(CHECKED_LABEL)} at ${t.stores} stores. Every deal names its store, its source and its check time — and says honestly whether it is really a deal.</p>
  <p>${bestOnly ? 'Showing the strongest cuts first: new lows, then the deepest discounts.' : 'Best deals first. Search, filter by category, store or discount, and sort — or open a deal to compare it across stores.'}</p>
  <div class="stats">
    <div class="stat"><b>${t.deals}</b><span>deals checked</span></div>
    <div class="stat"><b>${t.stores}</b><span>stores</span></div>
    <div class="stat"><b>${t.categories}</b><span>categories</span></div>
    <div class="stat"><b>${t.newLows}</b><span>new lows</span></div>
    <div class="stat"><b>${usd(Math.round(t.savedTotal))}</b><span>total savings</span></div>
  </div>
</section>`;
}

function renderList(bestOnly) {
  const f = filtersFromUrl();
  if (bestOnly) f.sort = 'best';
  const list = applyFilters(deals, f);
  app.innerHTML = heroHtml(bestOnly) + controlsHtml(f, list.length) + dealGrid(list, deals);
  wireControls(f, bestOnly);
}

function wireControls(f, bestOnly) {
  const read = () => {
    f.q = document.getElementById('q').value;
    f.category = document.getElementById('category').value;
    f.store = document.getElementById('store').value;
    f.minOff = Number(document.getElementById('minOff').value);
    f.sort = document.getElementById('sort').value;
    filtersToUrl(f);
    const list = applyFilters(deals, f);
    const grid = app.querySelector('.grid, .empty');
    const count = document.getElementById('count');
    if (grid) grid.outerHTML = dealGrid(list, deals);
    if (count) count.textContent = `${list.length} deal${list.length === 1 ? '' : 's'}`;
  };
  document.getElementById('q').addEventListener('input', read);
  for (const id of ['category', 'store', 'minOff', 'sort']) {
    document.getElementById(id).addEventListener('change', read);
  }
  document.getElementById('reset').addEventListener('click', () => {
    const fresh = defaultFilters();
    if (bestOnly) fresh.sort = 'best';
    history.replaceState(null, '', location.pathname + location.hash);
    renderList(bestOnly);
  });
}

function setNav(route) {
  document.querySelectorAll('.topnav a').forEach((a) => {
    const href = a.getAttribute('href');
    const on = (route === '/' && href === '#/') || (route === '/best' && href === '#/best') ||
      (route === '/compare' && href === '#/compare') || (route === '/about' && href === '#/about');
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const detail = hash.match(/^#\/deal\/([^/?]+)/);
  if (detail) {
    const found = deals.find((d) => d.id === decodeURIComponent(detail[1]));
    document.title = `${found ? found.title : 'Not found'} | DealBeacon`;
    app.innerHTML = found
      ? dealDetail(found, deals.filter((d) => d.group === found.group))
      : missing();
    setNav('');
  } else if (hash.startsWith('#/best')) {
    document.title = 'Best Black Friday deals | DealBeacon';
    renderList(true);
    setNav('/best');
  } else if (hash.startsWith('#/compare')) {
    document.title = 'Compare stores | DealBeacon';
    app.innerHTML = comparePage(multiStoreGroups(deals));
    setNav('/compare');
  } else if (hash.startsWith('#/about')) {
    document.title = 'How we check deals | DealBeacon';
    app.innerHTML = aboutPage();
    setNav('/about');
  } else {
    document.title = 'DealBeacon — Black Friday 2026 Deal Finder';
    renderList(false);
    setNav('/');
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
