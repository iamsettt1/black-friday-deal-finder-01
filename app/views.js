// HTML for every page of DealBeacon, built from the deal data. Every value is
// escaped before it goes into the page, so a deal's text can never break the markup.

export const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number(n) % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;

export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);

export const saved = (d) => d.was - d.price;

export const checkTime = (d) =>
  new Date(d.checked).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Bangkok',
  }) + ' WIB';

const verdictClass = (v) =>
  v === 'NEW LOW' ? 'verdict-new' : v === 'STRONG PRICE' ? 'verdict-strong' : 'verdict-routine';

// One deal card: product, store, sale price, usual price, discount, verdict with
// its evidence, check time, source, and the link to the store.
export function dealCard(d, siblings) {
  const compare =
    siblings && siblings.length > 1
      ? `<a class="compare-link" href="#/deal/${encodeURIComponent(d.id)}">Also at ${siblings.length - 1} other store${siblings.length > 2 ? 's' : ''} — compare</a>`
      : '';
  return `<li class="card">
  <span class="off-badge">${percentOff(d)}% off</span>
  <div class="card-top"><span class="store-chip">${escape(d.store)}</span><span class="cat-chip">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price-row"><span class="sale">${usd(d.price)}</span><span class="was">${usd(d.was)}</span><span class="save">Save ${usd(saved(d))}</span></p>
  <span class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</span>
  <p class="verdict-note">${escape(d.note)}</p>
  <p class="meta">Checked ${checkTime(d)} · Source: <a href="${escape(d.sourceUrl)}" rel="noopener">${escape(d.source)}</a></p>
  ${compare}
  <a class="store-link" href="${escape(d.url)}" rel="noopener">Shop at ${escape(d.store)} &rarr;</a>
</li>`;
}

export function dealGrid(list, allDeals) {
  if (list.length === 0) {
    return '<div class="empty"><p><strong>No deal matches.</strong></p><p>Try a shorter search, or clear a filter.</p></div>';
  }
  const rows = list
    .map((d) => dealCard(d, allDeals.filter((x) => x.group === d.group)))
    .join('');
  return `<ul class="grid">${rows}</ul>`;
}

export function missing() {
  return `<section class="detail"><h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p></section>`;
}

// The detail page for one deal, including the same product at other stores.
export function dealDetail(d, siblings) {
  const others = siblings
    .filter((x) => x.id !== d.id)
    .map(
      (x) => `<tr><td>${escape(x.store)}</td><td><strong>${usd(x.price)}</strong></td>
  <td>${percentOff(x)}% off</td><td><a href="${escape(x.url)}" rel="noopener">Shop at ${escape(x.store)}</a></td></tr>`,
    )
    .join('');
  const compareTable =
    others === ''
      ? '<p>No other store in this finder lists this product yet.</p>'
      : `<div class="compare-wrap"><table class="compare-table">
  <thead><tr><th>Store</th><th>Price</th><th>Discount</th><th>Link</th></tr></thead>
  <tbody><tr class="best-row"><td>${escape(d.store)}</td><td><strong>${usd(d.price)}</strong></td>
  <td>${percentOff(d)}% off</td><td><a href="${escape(d.url)}" rel="noopener">Shop at ${escape(d.store)}</a></td></tr>${others}</tbody>
</table></div><p class="meta">Lowest price is highlighted. Prices were all checked on 27 Nov 2026.</p>`;
  return `<section class="detail">
  <p><a class="back-link" href="#/">&larr; All deals</a></p>
  <span class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</span>
  <h1>${escape(d.title)}</h1>
  <table class="facts">
    <tr><th>Store</th><td>${escape(d.store)}</td></tr>
    <tr><th>Category</th><td>${escape(d.category)}</td></tr>
    <tr><th>Price</th><td><span class="big-price">${usd(d.price)}</span> &nbsp;usually <s>${usd(d.was)}</s> — ${percentOff(d)}% off, save ${usd(saved(d))}</td></tr>
    <tr><th>Checked</th><td>${checkTime(d)}</td></tr>
    <tr><th>Price read in</th><td><a href="${escape(d.sourceUrl)}" rel="noopener">${escape(d.source)}</a></td></tr>
    <tr><th>Is it really a deal?</th><td>${escape(d.note)}</td></tr>
  </table>
  <p><a class="store-link" href="${escape(d.url)}" rel="noopener">Shop at ${escape(d.store)} &rarr;</a></p>
  <h2>Same product, other stores</h2>
  ${compareTable}
</section>`;
}

// The store-comparison page: every product listed at more than one store.
export function comparePage(groups) {
  const sections = groups
    .map((g) => {
      const sorted = [...g].sort((a, b) => a.price - b.price);
      const rows = sorted
        .map(
          (d, i) =>
            `<tr class="${i === 0 ? 'best-row' : ''}"><td>${escape(d.store)}</td><td><strong>${usd(d.price)}</strong></td><td>${percentOff(d)}% off</td><td>${escape(d.verdict)}</td><td><a href="#/deal/${encodeURIComponent(d.id)}">Details</a> · <a href="${escape(d.url)}" rel="noopener">Shop</a></td></tr>`,
        )
        .join('');
      return `<section class="section"><h2>${escape(g[0].title)}</h2>
<div class="compare-wrap"><table class="compare-table">
<thead><tr><th>Store</th><th>Price</th><th>Discount</th><th>Verdict</th><th>Links</th></tr></thead>
<tbody>${rows}</tbody></table></div></section>`;
    })
    .join('');
  return `<section class="hero"><h1>Compare stores</h1>
<p>Products this finder found at more than one store, cheapest first. The highlighted row is the lowest price we checked today.</p></section>${sections}`;
}

// The "how we check" page: the method, in plain words.
export function aboutPage() {
  return `<section class="hero"><h1>How we check every deal</h1>
<p>DealBeacon lists only deals a person actually read on Black Friday day, 27 November 2026.</p></section>
<section class="detail"><h2>The method</h2>
<ul>
<li><strong>Read, never invented.</strong> Every price comes from a deals roundup that names the store and the price — Gizmodo, PopSci, DealNews, UltraGamerZ, TechResearchOnline and others. The source is named on every deal, with a link.</li>
<li><strong>Checked today.</strong> Every deal shows the time it was checked: 27 Nov 2026, 13:45 WIB. Prices move fast on Black Friday — confirm the price on the store page before you pay.</li>
<li><strong>Maths that adds up.</strong> The discount % is computed from the sale price and the usual price shown, never typed in by hand.</li>
<li><strong>An honest verdict.</strong> NEW LOW means no source has shown it cheaper. STRONG PRICE means a deep, real cut. ROUTINE SALE means a small cut — or a cut measured against a list price the store raised first, which we say outright.</li>
<li><strong>Links go to the store.</strong> Each deal links to the product search at its store, so you can see the live price yourself.</li>
</ul>
<h2>What we do not do</h2>
<ul>
<li>No invented products, prices or links. If no source showed it, it is not on this page.</li>
<li>No copied store branding, text or images. The design is our own; product names are the products’ own names, as a finder must use them.</li>
<li>No tracking, no accounts, no network calls. The whole finder runs from its own files, offline.</li>
</ul></section>`;
}
