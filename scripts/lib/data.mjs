// Where the dataset lives, and how a script loads it.
//
// The data files are plain browser scripts (`const NEW_STARTUPS = [...]`), so a page can
// load them with a <script> tag and no build step. Node has to evaluate them instead.
// Every script does that through this module: a file that moves is corrected here once,
// and one that cannot be read stops the script rather than looking like an empty list.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

export const NEW_FILE = "data/companies/new-startups.js";
export const REVIEW_FILE = "data/companies/new-startups.review.js";
export const SEEN_FILE = "data/companies/new-startups.seen.json";
export const NATIONAL_FILE = "data/national.js";

// Every file that puts entries on the map: [file, its constant, the size it holds].
// new-startups.js and institutes.js hold any size.
export const SOURCES = [
  ["data/companies/global.js", "COMPANIES_GLOBAL", "global"],
  ["data/companies/big.js", "COMPANIES_BIG", "big"],
  ["data/companies/mid.js", "COMPANIES_MID", "mid"],
  ["data/companies/startup.js", "COMPANIES_STARTUP", "startup"],
  [NEW_FILE, "NEW_STARTUPS"],
  ["data/institutes.js", "INSTITUTES"],
];

// The value of one constant in a data file's source text.
export const evaluate = (src, varName) => new Function(`${src};return ${varName};`)();

export function load(file, varName) {
  try {
    return evaluate(readFileSync(join(ROOT, file), "utf8"), varName);
  } catch (e) {
    throw new Error(`${file}: could not load ${varName} (${e.code === "ENOENT" ? "no such file" : e.message})`);
  }
}

// Everything on the map, with the file each entry is in, or as one list.
export const loadFiles = () => SOURCES.map(([file, varName]) => ({ file, entries: load(file, varName) }));
export const loadEntries = () => loadFiles().flatMap(f => f.entries);

export const loadReview = () => load(REVIEW_FILE, "NEW_STARTUP_REVIEW");
export const loadNational = () => load(NATIONAL_FILE, "NATIONAL");
export const loadNrw = () => load("data/regions.js", "REGIONS").find(r => r.id === "nrw");
export const loadSeen = () => JSON.parse(readFileSync(join(ROOT, SEEN_FILE), "utf8"));

// ── NRW and the three-year window ─────────────────────────────────────────────
// Same rule as isNewStartup in js/common.js: new while the company is in NRW, its first
// register entry is inside the window and its own stated founding year is not already
// older than it.

const WINDOW_YEARS = 3;
export const SCOPE_STATE = "nrw";

// "Amtsgericht Köln HRB 121273" → "Köln"
export const courtOf = (register) => (/^Amtsgericht (.+?) (?:HRB|HRA|GnR|PR|VR) /.exec(register ?? "") ?? [])[1] ?? "";

export const isoDay = (d) => d.toISOString().slice(0, 10);
export const addYears = (day, n) => `${+day.slice(0, 4) + n}${day.slice(4)}`;
export const windowStart = (now = new Date()) =>
  isoDay(new Date(Date.UTC(now.getUTCFullYear() - WINDOW_YEARS, now.getUTCMonth(), now.getUTCDate())));
export const leavesWindow = (e) => addYears(e.registered, WINDOW_YEARS);
export const isNew = (e, since = windowStart()) => e.state === SCOPE_STATE && inWindow(e, since);
export const inWindow = (e, since = windowStart()) => e.status !== "inactive" && e.registered >= since
  && !(e.founded && e.founded < +since.slice(0, 4));
