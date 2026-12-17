#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// New startups: coverage and maintenance report.
//
//   node scripts/new-startups.mjs           report as Markdown (stdout)
//   node scripts/new-startups.mjs --json    the same, machine-readable
//
// Reads data/companies/new-startups.js, new-startups.review.js, data/regions.js and
// data/national.js, and answers the questions that keep the Startups page honest:
//
//   • How many startups does the page hold, against how many were founded in
//     NRW in the same three-year window (Startup-Verband / startupdetector)?
//   • Where are the gaps — Bonn/Rhein-Sieg first, then by city and by sector?
//   • What needs doing: entries outside NRW or the window (move them to the size
//     file that fits), entries whose last check is older than
//     RECHECK_DAYS, founding counts that are out of date, a finder that has added
//     nothing for FINDER_STALE_DAYS, and who ages out next.
//
// It never edits data and never contacts the commercial register: register
// lookups stay manual (see NEW-STARTUPS.md for why). No dependencies. New names
// come from scripts/find-startups.mjs.
// ─────────────────────────────────────────────────────────────────────────────

import { NATIONAL_FILE, NEW_FILE, SCOPE_STATE, courtOf, inWindow, isNew, isoDay, leavesWindow, load, loadNational, loadNrw, loadReview, loadSeen, windowStart } from "./lib/data.mjs";

const JSON_OUT = process.argv.includes("--json");

const RECHECK_DAYS = 180;         // re-verify every entry about twice a year
const COUNTS_STALE_DAYS = 270;  // a half-year report is due every ~6 months
const SOON_DAYS = 90;             // "ages out within" horizon
const FINDER_STALE_DAYS = 45;     // three runs of the two-weekly finder with nothing merged

const NEW = load(NEW_FILE, "NEW_STARTUPS");
const REVIEW = loadReview();
const FINDER = loadSeen();
const NRW = loadNrw();
const HOME = new Set(NRW.homeArea.cities);
const NRW_COURTS = new Set(NRW.registerCourts);

const DAY = 864e5;
const now = new Date();
const today = isoDay(now);
const since = windowStart(now);
const daysBetween = (a, b) => Math.max(0, (Date.parse(b) - Date.parse(a)) / DAY);

const listed = NEW.filter(e => isNew(e, since));
const agedOut = NEW.filter(e => e.status !== "inactive" && !inWindow(e, since));
const outsideNrw = NEW.filter(e => e.state !== SCOPE_STATE && inWindow(e, since));
const inactive = NEW.filter(e => e.status === "inactive");
const overdue = listed.filter(e => daysBetween(e.verified, today) > RECHECK_DAYS);
const soon = listed
  .map(e => ({ e, leaves: leavesWindow(e) }))
  .filter(({ leaves }) => daysBetween(today, leaves) <= SOON_DAYS)
  .sort((a, b) => a.leaves.localeCompare(b.leaves));
const dateGaps = listed.filter(e => e.founded && e.founded !== +e.registered.slice(0, 4));

// NRW's foundings in the window, as the page computes it (foundingsInWindow in
// js/startups.js): each reported year or half-year prorated by overlap, the months
// after the latest one extrapolated from its daily rate.
const periods = loadNational().nrw.periods;
const periodRange = (k) => {
  if (!k.includes("-H")) return [`${k}-01-01`, `${+k + 1}-01-01`];
  const [y, h] = k.split("-");
  return h === "H1" ? [`${y}-01-01`, `${y}-07-01`] : [`${y}-07-01`, `${+y + 1}-01-01`];
};
const keys = Object.keys(periods).sort((a, b) => periodRange(a)[0].localeCompare(periodRange(b)[0]));
const latest = keys[keys.length - 1];
const end = isoDay(new Date(Date.parse(today) + DAY));
let counted = 0;
for (const k of keys) {
  const [s, e] = periodRange(k);
  counted += periods[k] * daysBetween(s > since ? s : since, e < end ? e : end) / daysBetween(s, e);
}
const [ls, le] = periodRange(latest);
const extrapolated = periods[latest] / daysBetween(ls, le) * daysBetween(le > since ? le : since, end);
const estimate = counted + extrapolated;
const countsAgeDays = daysBetween(le, today);
// When the finder's proposals last reached main. It finds about 30 names every two weeks,
// so a long silence means a pull request nobody reviewed, or a source that changed.
const finderAgeDays = daysBetween(FINDER.updated, today);

const count = (arr, key) => arr.reduce((m, e) => ((m[e[key]] = (m[e[key]] || 0) + 1), m), {});
const bySector = count(listed, "sector");
const home = listed.filter(e => HOME.has(e.city));
const byCity = count(listed.filter(e => !HOME.has(e.city)), "city");
// The review file also keeps candidates from outside NRW; only NRW's count here, as on the page.
const rejected = REVIEW.rejected.filter(r => NRW_COURTS.has(courtOf(r.register)));
const leads = REVIEW.leads.filter(l => (l.register ? NRW_COURTS.has(courtOf(l.register)) : l.state === SCOPE_STATE));
const byReason = count(rejected, "reason");

const report = {
  today, windowStart: since,
  listed: listed.length, outsideNrw: outsideNrw.map(e => e.name), agedOut: agedOut.map(e => e.name), inactive: inactive.map(e => e.name),
  foundings: {
    estimate: Math.round(estimate), extrapolated: Math.round(extrapolated),
    latestPeriod: latest, ageDays: Math.round(countsAgeDays),
    stale: countsAgeDays > COUNTS_STALE_DAYS,
  },
  coverage: listed.length / estimate,
  homeArea: { name: NRW.homeArea.name, listed: home.map(e => e.name) },
  cities: byCity, sectors: bySector,
  reviewed: REVIEW.reviewed, rejected: rejected.length, rejectedByReason: byReason,
  leads: leads.length,
  overdue: overdue.map(e => ({ name: e.name, verified: e.verified })),
  agesOutSoon: soon.map(({ e, leaves }) => ({ name: e.name, leaves })),
  foundedDiffersFromRegistered: dateGaps.map(e => ({ name: e.name, founded: e.founded, registered: e.registered })),
  finder: { updated: FINDER.updated, seen: FINDER.seen.length, ageDays: Math.round(finderAgeDays), stale: finderAgeDays > FINDER_STALE_DAYS },
};
report.maintenanceDue = report.outsideNrw.length > 0 || report.agedOut.length > 0 || report.overdue.length > 0 || report.foundings.stale || report.finder.stale;

if (JSON_OUT) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const pct = (x) => (x >= 0.01 ? `${(100 * x).toFixed(0)}%` : `${(100 * x).toFixed(1)}%`);
const out = [];
out.push(`# New startups — coverage report (${today})`, "");
out.push(`Window: first register entry on or after **${since}**.`, "");
const approx = (n) => (Math.round(n / 100) * 100).toLocaleString("en-US");
out.push(`**${listed.length} NRW startups listed** — about **${pct(report.coverage)}** of the`
  + ` ≈${approx(estimate)} startups founded in NRW in the window`
  + ` (Startup-Verband / startupdetector, all sectors; ≈${approx(extrapolated)}`
  + ` extrapolated from ${le} on). A verified sample, not a census.`, "");

out.push("## Maintenance", "");
const todo = [];
if (outsideNrw.length) todo.push(`- **Outside NRW** — the page covers NRW only, so move to the size file that fits: ${outsideNrw.map(e => e.name).join(", ")}`);
if (agedOut.length) todo.push(`- **Aged out of the window** — move to the size file that fits: ${agedOut.map(e => `${e.name} (registered ${e.registered})`).join(", ")}`);
if (overdue.length) todo.push(`- **Due for re-check** (last verified over ${RECHECK_DAYS} days ago): ${overdue.map(e => `${e.name} (${e.verified})`).join(", ")}`);
if (report.finder.stale) todo.push(`- **The finder has added nothing for ${report.finder.ageDays} days** — review the open pull request *New startups to review*, or read the *Find startups* run log: a source may have changed`);
if (report.foundings.stale) todo.push(`- **Founding counts are ${Math.round(countsAgeDays)} days past their latest period (${latest})** — add the newest report to ${NATIONAL_FILE}`);
out.push(...(todo.length ? todo : ["- Nothing due."]), "");
if (soon.length) out.push(`Ageing out within ${SOON_DAYS} days (last day in the window): ${soon.map(({ e, leaves }) => `${e.name} ${leaves}`).join(", ")}.`, "");

out.push("## Where in NRW", "");
out.push(`- **${NRW.homeArea.name}: ${home.length}**${home.length ? ` (${home.map(e => e.name).join(", ")})` : " — the gap to close first"}`);
for (const [c, n] of Object.entries(byCity).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) out.push(`- ${c}: ${n}`);
out.push("");

out.push("## By sector", "");
for (const [s, n] of Object.entries(bySector).sort((a, b) => b[1] - a[1])) out.push(`- ${s}: ${n}`);
out.push("");

out.push("## Review record", "");
out.push(`${listed.length + rejected.length} NRW candidates checked (last pass ${REVIEW.reviewed}):`
  + ` ${listed.length} listed, ${Object.entries(byReason).map(([r, n]) => `${n} ${r}`).join(", ")}.`
  + ` ${leads.length} leads not yet checked.`, "");
if (dateGaps.length) {
  out.push(`Stated founding year differs from the register year (expected for some; check none is an older business):`);
  for (const e of dateGaps) out.push(`- ${e.name}: founded ${e.founded}, registered ${e.registered}`);
  out.push("");
}
console.log(out.join("\n"));
