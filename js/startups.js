// The startups page (startups.html): tech startups founded in North
// Rhine-Westphalia in the last three years, Bonn/Rhein-Sieg first, each with its
// register entry and sources, followed by how complete the list is. The data is
// data/companies/new-startups.js, new-startups.review.js, data/regions.js and
// data/national.js; the sector palette, escaping, distance, the roles link and the
// NRW three-year rule come from js/common.js, shared with the map.
// Method: NEW-STARTUPS.md.

const REPO = 'https://github.com/robonn-club/industry-map/blob/main/';

// ── NRW: the home area and the register courts (data/regions.js) ─────────────

const NRW = REGIONS.find(r => r.id === NEW_SCOPE_STATE);
const HOME_NAME = NRW.homeArea.name;
const HOME_CITIES = new Set(NRW.homeArea.cities);
const isHomeArea = c => HOME_CITIES.has(c.city);
const BONN = { lat: 50.7374, lng: 7.0982 };
const kmFromBonn = c => Math.round(haversine(c.lat, c.lng, BONN.lat, BONN.lng));
// "Amtsgericht Köln HRB 121273" → "Köln"
const courtOf = register => (/^Amtsgericht (.+?) (?:HRB|HRA|GnR|PR|VR) /.exec(register || '') || [])[1] ?? '';
const NRW_COURTS = new Set(NRW.registerCourts);
const isNrwCourt = register => NRW_COURTS.has(courtOf(register));

// Every active startup still inside the window, newest register entry first.
// Inactive ones stay in the data file as a record and are named in the coverage
// panel, never listed as startups.
const STARTUPS = NEW_STARTUPS.filter(isNewStartup)
  .sort((a, b) => b.registered.localeCompare(a.registered) || a.name.localeCompare(b.name));
const INACTIVE = NEW_STARTUPS.filter(c => c.state === NEW_SCOPE_STATE && c.status === 'inactive');
// The review file also keeps candidates from outside NRW, so that nobody checks
// them twice. The page shows NRW's: the register court decides, and a lead whose
// register entry is still unknown says so with `state`.
const REJECTED = NEW_STARTUP_REVIEW.rejected.filter(r => isNrwCourt(r.register));
const LEADS = NEW_STARTUP_REVIEW.leads.filter(l => (l.register ? isNrwCourt(l.register) : l.state === NEW_SCOPE_STATE));

const REASON_LABEL = {
  'before-window': 'registered before the window',
  'not-german': 'not registered in Germany',
  'out-of-scope': "outside the map's sectors",
  'unverified': 'website could not be verified',
  'not-new': 'an older business, renamed',
  'duplicate': 'already on the map',
  'inactive': 'no longer active',
};
const SOURCE_LABEL = { register: 'Register', company: 'Imprint', press: 'Press', institution: 'Institution' };

const fmtMonth = iso => `${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
// "Bochum, 82 km from Bonn"; a startup in Bonn itself needs no distance.
const placeOf = c => (c.city === 'Bonn' ? 'Bonn' : `${c.city}, ${kmFromBonn(c)} km from Bonn`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// ── Coverage arithmetic ───────────────────────────────────────────────────────
// NRW's startup foundings in the same window. The reports count them per year
// ("2025") or per half-year ("2026-H1"): each period is prorated by the days it
// overlaps the window, and the days after the latest one are extrapolated from its
// daily rate. That part is kept separate, so the page can say how much of the
// figure is an estimate. scripts/new-startups.mjs does the same sum.

const DAY_MS = 864e5;
const daysBetween = (a, b) => Math.max(0, (Date.parse(b) - Date.parse(a)) / DAY_MS);
const periodRange = key => (key.includes('-H') ? halfRange(key) : [`${key}-01-01`, `${+key + 1}-01-01`]);

function foundingsInWindow(periods) {
  const end = isoDay(new Date(Date.parse(TODAY) + DAY_MS));   // the window includes today
  const keys = Object.keys(periods).sort((a, b) => periodRange(a)[0].localeCompare(periodRange(b)[0]));
  let counted = 0;
  for (const k of keys) {
    const [s, e] = periodRange(k);
    counted += periods[k] * daysBetween(s < NEW_SINCE ? NEW_SINCE : s, e > end ? end : e) / daysBetween(s, e);
  }
  const [ls, le] = periodRange(keys[keys.length - 1]);
  const rate = periods[keys[keys.length - 1]] / daysBetween(ls, le);
  const extrapolated = rate * daysBetween(le > NEW_SINCE ? le : NEW_SINCE, end);
  return { total: counted + extrapolated, extrapolated, since: le };
}

// Estimates are only good to a few percent, so they are shown to the hundred.
const fmtApprox = n => (Math.round(n / 100) * 100).toLocaleString('en-US');
const pct = (part, whole) => {
  const p = 100 * part / whole;
  return p >= 1 ? `${p.toFixed(0)}%` : `${p.toFixed(1)}%`;
};
const EST = foundingsInWindow(NATIONAL.nrw.periods);

// ── Filters: sectors (several), one area, free text — kept in the URL ────────
//   s  sectors, comma-separated   a  area: "bonn-rhein-sieg" or a city   q  search text
// The areas are Robonn's home area first, then every other city on the list,
// nearest to Bonn first.

const HOME_KEY = 'bonn-rhein-sieg';
const CITIES = [...new Set(STARTUPS.filter(c => !isHomeArea(c)).map(c => c.city))]
  .map(city => ({ city, km: kmFromBonn(STARTUPS.find(c => c.city === city)) }))
  .sort((a, b) => a.km - b.km || a.city.localeCompare(b.city));

const active = { sectors: new Set(), area: '', q: '' };

const sectorOk = c => active.sectors.size === 0 || active.sectors.has(c.sector);
const inArea = (c, key) => !key || (key === HOME_KEY ? isHomeArea(c) : c.city === key);
const areaOk = c => inArea(c, active.area);
const textOk = c => !active.q || [c.name, c.legalName, c.city, c.description]
  .join(' ').toLowerCase().includes(active.q.toLowerCase());
const passes = c => sectorOk(c) && areaOk(c) && textOk(c);
const anyFilter = () => active.sectors.size > 0 || !!active.area || !!active.q;

function clearFilters() {
  active.sectors.clear(); active.area = ''; active.q = '';
}

function readUrl() {
  const p = new URLSearchParams(location.search);
  (p.get('s') || '').split(',').forEach(s => { if (SECTOR_CONFIG[s]) active.sectors.add(s); });
  const a = p.get('a');
  if (a === HOME_KEY || CITIES.some(x => x.city === a)) active.area = a;
  active.q = (p.get('q') || '').trim();
}

function syncUrl() {
  const url = new URL(location.href);
  const set = (k, v) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
  set('s', [...active.sectors].join(','));
  set('a', active.area);
  url.searchParams.delete('r');          // the old state filter: NRW is the whole page now
  set('q', active.q);
  history.replaceState(null, '', url);
}

// ── Hero: four numbers, and how far to trust the last one ────────────────────

function renderHero() {
  const home = STARTUPS.filter(isHomeArea).length;
  const sectors = new Set(STARTUPS.map(c => c.sector)).size;
  const total = Object.keys(SECTOR_CONFIG).length;
  const stat = (value, label) => `<div class="su-stat"><dt>${label}</dt><dd>${value}</dd></div>`;
  document.getElementById('su-stats').innerHTML = [
    stat(STARTUPS.length, 'startups listed in NRW'),
    stat(home, `in ${esc(HOME_NAME)}`),
    stat(sectors === total ? `${sectors}` : `${sectors}<span class="su-of"> of ${total}</span>`, 'sectors'),
    stat(`≈${pct(STARTUPS.length, EST.total)}`,
      `of NRW's startups founded in that time &middot; <a href="#su-coverage">how complete?</a>`),
  ].join('');
}

// ── Timeline: one dot per startup, placed by its register date ───────────────
// A dot plot with greedy stacking: dots are laid out oldest first, each one on
// the lowest row where it clears its neighbours, so dense months stack upward
// instead of overlapping. One colour (the gold that marks new startups on the
// map); a filter dims the dots it hides, so the strip and the list stay linked.
// The hit target is the nearest dot to the pointer, not the 10 px mark.

const tlPlot = document.getElementById('su-tl-plot');
const tlTip = document.getElementById('su-tip');
const TL_SURFACE = '#293740';
let tlDots = [];          // [{ c, x, y }] in plot pixels, from the last layout
let tlHover = null;

const byYear = () => {
  const out = {};
  STARTUPS.forEach(c => { const y = c.registered.slice(0, 4); out[y] = (out[y] || 0) + 1; });
  return out;
};

function renderTimelineCaption() {
  const years = Object.entries(byYear()).sort((a, b) => a[0].localeCompare(b[0]))
    .map(([y, n]) => `${n} in ${y}`);
  const summary = years.length > 1
    ? `${years.slice(0, -1).join(', ')} and ${years[years.length - 1]}`
    : (years[0] ?? 'none yet');
  document.getElementById('su-tl-cap').innerHTML =
    `<span>When each startup first entered the commercial register,
     ${esc(fmtDay(NEW_SINCE))} to today</span>
     <span class="su-sr">: ${esc(summary)}.</span>`;
}

function layoutTimeline() {
  const W = tlPlot.clientWidth;
  if (!W) return;
  const r = W < 560 ? 4.5 : 5.5;
  const gap = 2 * r + 3;                     // centre-to-centre spacing, ring included
  const padX = r + 4;
  const span = daysBetween(NEW_SINCE, TODAY) || 1;
  const xOf = iso => padX + (daysBetween(NEW_SINCE, iso) / span) * (W - 2 * padX);

  // Oldest first, each dot on the lowest free row.
  const rows = [];                           // rows[level] = x positions placed
  const placed = STARTUPS.slice().sort((a, b) => a.registered.localeCompare(b.registered)).map(c => {
    const x = xOf(c.registered);
    let level = 0;
    while ((rows[level] || []).some(px => Math.abs(px - x) < gap)) level++;
    (rows[level] = rows[level] || []).push(x);
    return { c, x, level };
  });
  const levels = Math.max(1, rows.length);
  const top = 6;
  const base = top + levels * gap + 4;       // y of the axis line
  const H = base + 30;                       // axis ticks and year labels
  tlDots = placed.map(d => ({ c: d.c, x: d.x, y: base - 4 - r - d.level * gap }));

  // Year boundaries inside the window, and a label centred in each year's span
  // when it fits: the year and how many startups it holds.
  const counts = byYear();
  const bounds = [NEW_SINCE];
  for (let y = +NEW_SINCE.slice(0, 4) + 1; `${y}-01-01` <= TODAY; y++) bounds.push(`${y}-01-01`);
  bounds.push(TODAY);
  const ticks = bounds.slice(1, -1).map(b =>
    `<line class="su-tl-tick" x1="${xOf(b)}" x2="${xOf(b)}" y1="${base}" y2="${base + 6}"/>`).join('');
  const labels = bounds.slice(0, -1).map((b, i) => {
    const x0 = xOf(b), x1 = xOf(bounds[i + 1]), w = x1 - x0;
    const year = b.slice(0, 4), n = counts[year] || 0;
    const full = `${year} · ${n}`;
    const text = w >= full.length * 7 + 8 ? full : w >= year.length * 7 + 4 ? year : '';
    return text ? `<text class="su-tl-year" x="${(x0 + x1) / 2}" y="${base + 20}" text-anchor="middle">${esc(text)}</text>` : '';
  }).join('');

  const dots = tlDots.map((d, i) =>
    `<circle class="su-dot" data-i="${i}" cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${r}"/>`).join('');

  tlPlot.innerHTML = `<svg class="su-tl-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"
      role="img" aria-labelledby="su-tl-cap">
    <line class="su-tl-axis" x1="${padX}" x2="${W - padX}" y1="${base}" y2="${base}"/>
    ${ticks}${labels}${dots}
  </svg>`;
  dimTimeline();
}

// Filters dim the dots they hide; the layout does not move.
function dimTimeline() {
  tlPlot.querySelectorAll('.su-dot').forEach(el => {
    el.classList.toggle('is-dim', !passes(tlDots[+el.dataset.i].c));
  });
}

function nearestDot(evt) {
  const box = tlPlot.getBoundingClientRect();
  const px = evt.clientX - box.left, py = evt.clientY - box.top;
  let best = null, bestD = 18;               // pointer only has to be closest, within 18 px
  tlDots.forEach((d, i) => {
    const dist = Math.hypot(d.x - px, d.y - py);
    if (dist < bestD) { best = i; bestD = dist; }
  });
  return best;
}

function showTip(i) {
  if (tlHover !== null) tlPlot.querySelector(`.su-dot[data-i="${tlHover}"]`)?.classList.remove('is-hover');
  tlHover = i;
  if (i === null) { tlTip.hidden = true; tlPlot.classList.remove('is-pointing'); return; }
  const d = tlDots[i];
  tlPlot.querySelector(`.su-dot[data-i="${i}"]`)?.classList.add('is-hover');
  tlPlot.classList.add('is-pointing');
  // Names are contributor data: built with textContent, never innerHTML.
  const name = document.createElement('strong');
  name.textContent = d.c.name;
  const when = document.createElement('span');
  when.textContent = `Registered ${fmtDay(d.c.registered)}`;
  const what = document.createElement('span');
  what.textContent = `${SECTOR_CONFIG[d.c.sector].label} · ${d.c.city}`;
  tlTip.replaceChildren(name, when, what);
  tlTip.hidden = false;
  // Above the dot, kept inside the figure.
  const plotBox = tlPlot.getBoundingClientRect(), figBox = tlTip.parentElement.getBoundingClientRect();
  const left = Math.min(Math.max(plotBox.left - figBox.left + d.x - tlTip.offsetWidth / 2, 0),
    figBox.width - tlTip.offsetWidth);
  tlTip.style.left = `${left}px`;
  tlTip.style.top = `${plotBox.top - figBox.top + d.y - tlTip.offsetHeight - 12}px`;
}

tlPlot.addEventListener('pointermove', e => {
  const i = nearestDot(e);
  if (i !== tlHover) showTip(i);
});
tlPlot.addEventListener('pointerleave', () => showTip(null));
tlPlot.addEventListener('click', e => {
  const i = nearestDot(e);
  if (i !== null) goToCard(tlDots[i].c);
});

// Re-lay the strip when its width changes (window resize, phone rotation).
let tlFrame = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(tlFrame);
  tlFrame = requestAnimationFrame(() => { showTip(null); layoutTimeline(); });
}).observe(tlPlot);

// ── Toolbar ───────────────────────────────────────────────────────────────────

const sectorBox = document.getElementById('su-sectors');
const areaSelect = document.getElementById('su-area');
const searchInput = document.getElementById('su-search');
const clearBtn = document.getElementById('su-clear');

[['all', 'All', '#64748b'], ...Object.entries(SECTOR_CONFIG).map(([k, v]) => [k, v.label, v.color])]
  .forEach(([sector, label, color]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-btn';
    btn.dataset.sector = sector;
    btn.style.setProperty('--clr', color);
    btn.innerHTML = (sector === 'all' ? '' : `<span class="chip-icon">${sectorIconSvg(sector)}</span>`)
      + `<span>${esc(label)}</span><span class="chip-count"></span>`;
    btn.addEventListener('click', () => {
      if (sector === 'all') active.sectors.clear();
      else active.sectors.has(sector) ? active.sectors.delete(sector) : active.sectors.add(sector);
      render();
    });
    sectorBox.appendChild(btn);
  });

areaSelect.addEventListener('change', () => { active.area = areaSelect.value; render(); });
searchInput.addEventListener('input', () => { active.q = searchInput.value.trim(); render(); });
clearBtn.addEventListener('click', () => { clearFilters(); render(); });

// Each control counts what it would show under the *other* active filters, the
// same rule as the map's chips, so the numbers say where the startups are before
// anyone clicks.
function renderControls() {
  let inScope = 0;
  sectorBox.querySelectorAll('.filter-btn').forEach(b => {
    const s = b.dataset.sector;
    const pressed = s === 'all' ? active.sectors.size === 0 : active.sectors.has(s);
    b.classList.toggle('active', pressed);
    b.setAttribute('aria-pressed', String(pressed));
    if (s === 'all') return;
    const n = STARTUPS.filter(c => c.sector === s && areaOk(c) && textOk(c)).length;
    b.querySelector('.chip-count').textContent = n;
    const empty = n === 0 && !active.sectors.has(s);
    b.classList.toggle('chip-empty', empty);
    b.disabled = empty;   // inactive, for keyboards and screen readers too
    inScope += n;
  });
  sectorBox.querySelector('[data-sector="all"] .chip-count').textContent = inScope;

  // The home area is always offered, even when empty: picking it shows the gap.
  const inAreaN = key => STARTUPS.filter(c => inArea(c, key) && sectorOk(c) && textOk(c)).length;
  const option = (key, label) => `<option value="${escapeAttr(key)}">${esc(label)} (${inAreaN(key)})</option>`;
  areaSelect.innerHTML = option('', 'All NRW') + option(HOME_KEY, HOME_NAME)
    + (CITIES.length ? `<optgroup label="Elsewhere in NRW">${CITIES.map(x => option(x.city, x.city)).join('')}</optgroup>` : '');
  areaSelect.value = active.area;
  if (searchInput.value.trim() !== active.q) searchInput.value = active.q;
  clearBtn.hidden = !anyFilter();
}

// ── The list ──────────────────────────────────────────────────────────────────

function cardHtml(c) {
  const cfg = SECTOR_CONFIG[c.sector];
  const sources = (c.sources || []).map(s => `<li>
      <a href="${escapeAttr(s.url)}" target="_blank" rel="noopener noreferrer">${esc(SOURCE_LABEL[s.type] ?? s.type)}&nbsp;&#8599;</a>
      <span>${esc(s.note || '')}</span>
    </li>`).join('');
  return `<article class="su-card" id="${escapeAttr(startupAnchor(c.name))}" tabindex="-1" style="--sector-clr:${cfg.color}">
    <div class="su-card-head">
      <h3 class="su-name">${esc(c.name)}</h3>
      <span class="su-reg" title="First entry in the commercial register: ${escapeAttr(fmtDay(c.registered))}">${esc(fmtMonth(c.registered))}</span>
    </div>
    <p class="su-meta"><span class="su-sector" style="color:${cfg.color}">${sectorIconSvg(c.sector)}</span>
      <span>${esc(cfg.label)} &middot; ${esc(placeOf(c))}${c.founded ? ` &middot; founded ${esc(c.founded)}` : ''}</span></p>
    <p class="su-desc">${esc(c.description)}</p>
    <div class="su-actions">
      <a class="su-btn" href="${escapeAttr(c.website)}" target="_blank" rel="noopener noreferrer">Website&nbsp;&#8599;</a>
      <a class="su-link" href="${escapeAttr(jobsUrl(c))}" target="_blank" rel="noopener noreferrer">${jobsLabel(c)}&nbsp;&#8599;</a>
      <a class="su-link" href="index.html?c=${encodeURIComponent(c.name)}">Show on map&nbsp;&rarr;</a>
    </div>
    <details class="su-sources">
      <summary>Sources <span class="su-n">${(c.sources || []).length}</span></summary>
      <ul>${sources}</ul>
      <p class="su-checked">${esc(c.legalName)} &middot; ${esc(c.register)} &middot; checked ${esc(fmtDay(c.verified))}</p>
    </details>
  </article>`;
}

const SUGGEST = `<a href="${REPO}CONTRIBUTING.md#add-a-new-startup" target="_blank" rel="noopener noreferrer">Suggest one</a>`;

// Bonn/Rhein-Sieg comes first and never disappears without saying why: an empty
// home area is a gap in this list, and the page asks for help filling it.
function homeHtml(list) {
  const cards = list.filter(isHomeArea);
  let body;
  if (cards.length) body = `<div class="su-cards">${cards.map(cardHtml).join('')}</div>`;
  else if (!STARTUPS.some(isHomeArea)) body = `<div class="su-empty su-empty-home">
      <p><strong>No startup in ${esc(HOME_NAME)} has passed the check yet.</strong>
        Bonn's universities, institutes and hubs spin out young companies every year, so this is a gap
        in the list. Know one founded since ${esc(fmtDay(NEW_SINCE))}? ${SUGGEST}.</p>
    </div>`;
  else body = `<div class="su-empty su-empty-home"><p>None in ${esc(HOME_NAME)} match these filters.</p></div>`;
  return `<section class="su-year su-home" aria-labelledby="su-home-title">
    <h2 class="su-year-title" id="su-home-title">${esc(HOME_NAME)} <span class="su-n">${cards.length}</span>
      <span class="su-year-note">Robonn's home</span></h2>
    ${body}
  </section>`;
}

function emptyHtml() {
  return `<div class="su-empty">
    <p><strong>No startups match these filters.</strong></p>
    <p><button type="button" class="su-empty-clear">Clear filters</button></p>
  </div>`;
}

function renderList() {
  const list = STARTUPS.filter(passes);
  document.getElementById('su-count').textContent = anyFilter()
    ? `Showing ${list.length} of ${STARTUPS.length}`
    : plural(STARTUPS.length, 'startup', 'startups');

  // The home area first (unless another city is picked), then the rest of NRW
  // grouped by the year of the register entry, newest first.
  const showHome = !active.area || active.area === HOME_KEY;
  const rest = list.filter(c => !isHomeArea(c));
  const years = [...new Set(rest.map(c => c.registered.slice(0, 4)))];
  const restHtml = years.map(y => {
    const cards = rest.filter(c => c.registered.startsWith(y));
    return `<section class="su-year" aria-labelledby="su-y-${y}">
      <h2 class="su-year-title" id="su-y-${y}">${showHome ? 'Elsewhere in NRW, registered' : 'Registered'} in ${y} <span class="su-n">${cards.length}</span></h2>
      <div class="su-cards">${cards.map(cardHtml).join('')}</div>
    </section>`;
  }).join('');
  document.getElementById('su-list').innerHTML = (showHome ? homeHtml(list) : '')
    + (restHtml || (!list.length ? emptyHtml() : ''));
}

document.getElementById('su-list').addEventListener('click', e => {
  if (!e.target.closest('.su-empty-clear')) return;
  clearFilters();
  render();
});

// ── How complete it is ────────────────────────────────────────────────────────

function renderCoverage() {
  const listed = STARTUPS.length;
  const rej = REJECTED;
  const checked = listed + rej.length;

  // What was checked and left out, by reason, largest first.
  const byReason = {};
  rej.forEach(r => { byReason[r.reason] = (byReason[r.reason] || 0) + 1; });
  const reasons = Object.entries(byReason).sort((a, b) => b[1] - a[1])
    .map(([r, n]) => `${n} ${REASON_LABEL[r] ?? r}`);
  const items = rej.slice().sort((a, b) => a.name.localeCompare(b.name)).map(r => `<li>
      <span class="rej-name">${r.source ? `<a href="${escapeAttr(r.source)}" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a>` : esc(r.name)}</span>
      <span class="rej-reason">${esc(REASON_LABEL[r.reason] ?? r.reason)}${r.registered ? ` &middot; registered ${esc(fmtDay(r.registered))}` : ''}</span>
      ${r.note ? `<span class="rej-note">${esc(r.note)}</span>` : ''}
    </li>`).join('');
  const leads = LEADS.map(l => {
    const name = l.source ? `<a href="${escapeAttr(l.source)}" target="_blank" rel="noopener noreferrer">${esc(l.name)}</a>` : esc(l.name);
    return l.city ? `${name} (${esc(l.city)})` : name;
  }).join(', ');

  // Where in NRW the list has its startups: the home area first, even when it
  // has none, then each city nearest to Bonn first. One gold bar per row, each
  // labelled with its count, so the bars never have to be read for a value.
  const rowsData = [{ label: HOME_NAME, n: STARTUPS.filter(isHomeArea).length, km: null },
    ...CITIES.map(x => ({ label: x.city, n: STARTUPS.filter(c => c.city === x.city).length, km: x.km }))];
  const maxN = Math.max(1, ...rowsData.map(r => r.n));
  const rows = rowsData.map(r => `<li class="cov-row${r.n ? '' : ' cov-gap'}">
      <span class="cov-state">${esc(r.label)}</span>
      <span class="cov-bars" aria-hidden="true"><span class="cov-bar cov-mine" style="width:${(100 * r.n / maxN).toFixed(1)}%"></span></span>
      <span class="cov-num">${r.n}<span class="su-sr"> listed</span>${r.km !== null ? ` <span class="cov-sep" aria-hidden="true">/</span> ${r.km} km` : ''}</span>
    </li>`).join('');

  document.getElementById('su-coverage').innerHTML = `
    <h2 class="su-h2" id="cov-title">How complete is this list?</h2>
    <div class="su-cov-grid">
      <div>
        <p class="su-cov-lead"><strong>${listed}</strong> of <strong>≈${fmtApprox(EST.total)}</strong>
          startups founded in NRW since ${esc(fmtDay(NEW_SINCE))}: about <strong>${pct(listed, EST.total)}</strong>.</p>
        <p class="su-text">Every entry is checked by hand, one company at a time. Discovery goes through
          universities, research institutes, NRW funding programmes and the startup press. The list therefore
          leans towards spin-offs and funded startups that someone has written about. The newest months are
          the thinnest, because coverage lags founding. Every two weeks a script collects new NRW names,
          and each one waits below until it has been checked.</p>

        <h3 class="su-h3">What was checked</h3>
        <div class="su-meter" role="img" aria-label="${listed} of ${checked} candidates checked made the list">
          <span class="su-meter-fill" style="width:${checked ? (100 * listed / checked).toFixed(1) : 0}%"></span>
        </div>
        <p class="su-text"><strong>${listed} of ${checked}</strong> NRW candidates made the list.${reasons.length
          ? ` Left out: ${esc(reasons.join(', '))}.` : ''}</p>
        ${rej.length ? `<details class="su-details">
          <summary>All ${rej.length} left out, with the reason</summary>
          <ul class="rej-list">${items}</ul>
        </details>` : ''}
        ${INACTIVE.length ? `<p class="su-fine">No longer active, kept as a record: ${INACTIVE.map(c => esc(c.name)).join(', ')}.</p>` : ''}
        ${leads ? `<details class="su-details">
          <summary>${plural(LEADS.length, 'more name', 'more names')} from the press, not checked yet</summary>
          <p class="su-fine">Named in sources, and not on this list until someone has checked them: ${leads}.</p>
        </details>` : ''}
      </div>

      <div>
        <h3 class="su-h3">Where in NRW the list has them</h3>
        <p class="cov-key">
          <span class="cov-k"><span class="cov-swatch cov-mine"></span>Startups listed, and the distance from Bonn</span>
        </p>
        <ul class="cov-rows">${rows}</ul>
        <p class="su-fine">${esc(HOME_NAME)} is Bonn and the 19 towns of the Rhein-Sieg-Kreis.
          NRW founded ${NATIONAL.states.nrw} startups in ${esc(NATIONAL_LATEST_LABEL)} alone:
          ${pct(NATIONAL.states.nrw, Object.values(NATIONAL.states).reduce((a, b) => a + b, 0))} of Germany's.</p>
      </div>
    </div>
    <p class="su-fine su-source">NRW count: <a href="${escapeAttr(NATIONAL.nrw.url)}" target="_blank" rel="noopener noreferrer">Startup-Verband and startupdetector</a>,
      all sectors, counted when a startup enters the register${EST.extrapolated >= 1
        ? `; the ≈${fmtApprox(EST.extrapolated)} since ${esc(fmtDay(EST.since))} are extrapolated from the latest half-year` : ''}.
      Last full check of this list ${esc(fmtDay(NEW_STARTUP_REVIEW.reviewed))}. A startup leaves this page three years
      after its register entry and stays on the map.
      <a href="${REPO}NEW-STARTUPS.md" target="_blank" rel="noopener noreferrer">How this list is built</a></p>`;
}

// ── Going to one startup ──────────────────────────────────────────────────────
// From a timeline dot, or from the map (startups.html#startup-…). If the filters
// hide that card, they are cleared first: asking for a startup by name should
// never land on nothing.

function goToCard(c) {
  const id = startupAnchor(c.name);
  if (location.hash === `#${id}`) revealCard(id);
  else location.hash = id;               // hashchange → revealCard
}

function revealCard(id) {
  let card = document.getElementById(id);
  if (!card && STARTUPS.some(c => startupAnchor(c.name) === id)) {
    clearFilters();
    render();
    card = document.getElementById(id);
  }
  if (!card) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  card.scrollIntoView({ block: 'center', behavior: motion });
  card.focus({ preventScroll: true });
}

window.addEventListener('hashchange', () => revealCard(location.hash.slice(1)));

// ── Render ────────────────────────────────────────────────────────────────────

function render() {
  renderControls();
  renderList();
  dimTimeline();
  syncUrl();
}

readUrl();
renderHero();
renderTimelineCaption();
renderCoverage();
render();
layoutTimeline();

// The browser jumps to a #startup-… anchor before this script has drawn the
// cards, so reveal it now that they exist; :target in the CSS highlights it.
if (location.hash) revealCard(location.hash.slice(1));
