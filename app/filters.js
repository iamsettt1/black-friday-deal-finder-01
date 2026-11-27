// Filtering and sorting for the deal list. One job: take the full deal list and a
// set of filter choices, return the deals to show, in the order to show them.
// Every choice reads from the URL too, so a filtered view is a shareable link
// (and a screenshot can capture a filter working).

import { percentOff, saved } from './views.js';

export const CATEGORIES = ['TVs', 'Laptops', 'Audio', 'Smart home', 'Kitchen', 'Vacuums', 'Gaming', 'Toys'];
export const STORES = ['Amazon', 'Best Buy', 'Walmart', 'Target', 'Newegg'];

export const SORTS = {
  best: 'Best deals first',
  saving: 'Biggest saving ($)',
  low: 'Lowest price',
  high: 'Highest price',
  discount: 'Biggest discount %',
};

export function defaultFilters() {
  return { q: '', category: 'all', store: 'all', minOff: 0, sort: 'best' };
}

// Read the current filter choices out of the address bar (?q=&category=&store=&min=&sort=).
export function filtersFromUrl() {
  const params = new URLSearchParams(location.search);
  const f = defaultFilters();
  f.q = params.get('q') ?? '';
  const cat = params.get('category') ?? 'all';
  f.category = CATEGORIES.includes(cat) ? cat : 'all';
  const store = params.get('store') ?? 'all';
  f.store = STORES.includes(store) ? store : 'all';
  const min = Number(params.get('min') ?? 0);
  f.minOff = [0, 20, 30, 40, 50].includes(min) ? min : 0;
  const sort = params.get('sort') ?? 'best';
  f.sort = sort in SORTS ? sort : 'best';
  return f;
}

// Write the current choices back into the address bar without reloading.
export function filtersToUrl(f) {
  const params = new URLSearchParams();
  if (f.q) params.set('q', f.q);
  if (f.category !== 'all') params.set('category', f.category);
  if (f.store !== 'all') params.set('store', f.store);
  if (f.minOff) params.set('min', String(f.minOff));
  if (f.sort !== 'best') params.set('sort', f.sort);
  const query = params.toString();
  history.replaceState(null, '', query ? `${location.pathname}?${query}${location.hash}` : `${location.pathname}${location.hash}`);
}

export function applyFilters(all, f) {
  const q = f.q.trim().toLowerCase();
  let list = all.filter((d) => {
    if (f.category !== 'all' && d.category !== f.category) return false;
    if (f.store !== 'all' && d.store !== f.store) return false;
    if (percentOff(d) < f.minOff) return false;
    if (q !== '' && !`${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    // Best deals first: new lows first, then by discount %, then by dollars saved.
    best: (a, b) =>
      (a.verdict === 'NEW LOW' ? 0 : a.verdict === 'STRONG PRICE' ? 1 : 2) -
        (b.verdict === 'NEW LOW' ? 0 : b.verdict === 'STRONG PRICE' ? 1 : 2) ||
      percentOff(b) - percentOff(a) ||
      saved(b) - saved(a),
    saving: (a, b) => saved(b) - saved(a),
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    discount: (a, b) => percentOff(b) - percentOff(a),
  };
  list = [...list].sort(by[f.sort]);
  return list;
}

// Products listed at more than one store, for the compare page.
export function multiStoreGroups(all) {
  const byGroup = new Map();
  for (const d of all) {
    if (!byGroup.has(d.group)) byGroup.set(d.group, []);
    byGroup.get(d.group).push(d);
  }
  return [...byGroup.values()].filter((g) => g.length > 1);
}

// Totals for the hero stats strip: deals, stores, categories, dollars saved.
export function totals(all) {
  return {
    deals: all.length,
    stores: new Set(all.map((d) => d.store)).size,
    categories: new Set(all.map((d) => d.category)).size,
    savedTotal: all.reduce((sum, d) => sum + saved(d), 0),
    newLows: all.filter((d) => d.verdict === 'NEW LOW').length,
  };
}
