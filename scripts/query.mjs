#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Ask the dataset a question, instead of reading its files. Offline, changes nothing.
//
//   node scripts/query.mjs --state bavaria --sector agriculture   entries, one per line
//   node scripts/query.mjs --text welding                         words in name or description
//   node scripts/query.mjs --new --count state                    how many, by any field
//   node scripts/query.mjs --show "Fuzzware"                      one entry in full, with file:line
//   node scripts/query.mjs --known "Interloom" franka.de "Amtsgericht Bonn HRB 7"
//                                                                 already on the map, rejected, a lead or seen?
//
// Filters   --state --sector --size (several values with commas), --city, --text,
//           --type company|institute, --new (founded in the last three years)
// Output    --fields name,city,website   --json   --limit 40
//
// The data files hold about 40,000 tokens' worth of text and a typical answer needs a few
// hundred, so people and AI agents both save by asking here first. The limit keeps a wide
// question from printing everything; the last line always says what was left out.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { REVIEW_FILE, ROOT, SEEN_FILE, isNew, loadFiles, loadReview, loadSeen } from "./lib/data.mjs";
import { hostOf, normName, registerKey } from "./find-startups.mjs";

const DEFAULT_LIMIT = 40;
const DEFAULT_FIELDS = ["name", "city", "state", "sector", "size", "host"];

// ── The entries, with the fields a filter needs ───────────────────────────────

// `type`, `host`, `new` and `file` are not in the data; they follow from it.
export const withDerived = (files) => files.flatMap(({ file, entries }) => entries.map(e => ({
  ...e,
  type: file.endsWith("institutes.js") ? "institute" : "company",
  host: hostOf(e.website),
  new: isNew(e),
  file,
})));

const list = (s) => s.toLowerCase().split(",").map(v => v.trim()).filter(Boolean);

// A misspelt state would otherwise look like a state with no entries.
export function select(entries, { state, sector, size, type, city, text, new: onlyNew } = {}) {
  let out = entries;
  for (const [field, wanted] of Object.entries({ state, sector, size, type })) {
    if (wanted === undefined) continue;
    const valid = new Set(entries.map(e => e[field]));
    const values = list(wanted);
    const wrong = values.filter(v => !valid.has(v));
    if (wrong.length || !values.length) throw new Error(`unknown ${field} "${wrong.join(", ")}". Use one of: ${[...valid].sort().join(", ")}`);
    out = out.filter(e => values.includes(e[field]));
  }
  if (city) out = out.filter(e => e.city.toLowerCase().includes(city.toLowerCase()));
  if (text) {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    out = out.filter(e => words.every(w => `${e.name} ${e.description}`.toLowerCase().includes(w)));
  }
  return onlyNew ? out.filter(e => e.new) : out;
}

export function checkFields(entries, fields) {
  const valid = new Set(entries.flatMap(e => Object.keys(e)));
  const wrong = fields.filter(f => !valid.has(f));
  if (wrong.length) throw new Error(`unknown field "${wrong.join(", ")}". Use any of: ${[...valid].sort().join(", ")}`);
}

const cell = (v) => v === undefined || v === "" ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v);

export function renderList(found, fields, limit) {
  const shown = found.slice(0, limit);
  const out = shown.length ? [fields.join(" | "), ...shown.map(e => fields.map(f => cell(e[f])).join(" | "))] : [];
  const rest = found.length - shown.length;
  out.push(rest ? `… ${rest} more of ${found.length}: narrow the filters, or use --limit ${found.length}` : `${found.length} ${found.length === 1 ? "entry" : "entries"}`);
  return out.join("\n");
}

export function renderCount(found, field) {
  const counts = new Map();
  for (const e of found) counts.set(cell(e[field]), (counts.get(cell(e[field])) ?? 0) + 1);
  return [...[...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v, n]) => `${v}: ${n}`), `total: ${found.length}`].join("\n");
}

// ── One entry, as it stands in its file ───────────────────────────────────────

// Entries are flat objects with their braces on lines of their own, at one indent.
export function findInSource(src, name) {
  const lines = src.split("\n");
  const at = lines.findIndex(l => l.includes(`name: ${JSON.stringify(name)}`));
  if (at === -1) return null;
  let from = at;
  while (from > 0 && !/^\s*\{/.test(lines[from])) from--;
  const close = `${lines[from].match(/^\s*/)[0]}}`;
  let to = at;
  while (to < lines.length - 1 && !lines[to].startsWith(close)) to++;
  return { line: from + 1, text: lines.slice(from, to + 1).join("\n") };
}

// ── Is this startup known? ────────────────────────────────────────────────────

// Everything anyone has looked at, with where it ended up. The same three keys as the
// finder: name or legal name, website host, register entry.
export function knownIndex(files, review, seen) {
  const row = (e, where, file) => ({
    name: e.name, where, file,
    names: [e.name, e.legalName].filter(Boolean).map(normName),
    host: e.host ?? hostOf(e.website),
    register: e.register ? registerKey(e.register) : "",
  });
  return [
    ...files.flatMap(({ file, entries }) => entries.map(e => row(e, "on the map", file))),
    ...review.rejected.map(r => row(r, `rejected ${r.checked}: ${review.reasons[r.reason]}${r.note ? ` ${r.note}` : ""}`, REVIEW_FILE)),
    ...review.leads.map(l => row(l, `lead, not checked yet: ${l.note ?? "no note"}`, REVIEW_FILE)),
    ...seen.seen.map(s => row(s, `seen ${s.found}: ${s.outcome}`, SEEN_FILE)),
  ];
}

const REGISTER = /^Amtsgericht .+ (?:HRB|HRA|GnR|PR|VR) \d+/;

export function lookUp(question, index) {
  const name = normName(question);
  const host = question.includes(".") ? hostOf(/^https?:/.test(question) ? question : `https://${question}`) : "";
  const register = REGISTER.test(question) ? registerKey(question) : "";
  const hits = index.filter(r => r.names.includes(name) || (host && r.host === host) || (register && r.register === register));
  // The finder remembers what it proposed, so a lead or a startup is in the seen file too.
  const best = hits.filter(h => h.file !== SEEN_FILE);
  if (hits.length) return { hits: best.length ? best : hits.slice(0, 1), similar: [] };
  const similar = name.length < 4 ? [] : [...new Set(index
    .filter(r => r.names.some(n => n.length >= 4 && (` ${n} `.includes(` ${name} `) || ` ${name} `.includes(` ${n} `))))
    .map(r => r.name))];
  return { hits: [], similar };
}

const renderLookUp = (question, { hits, similar }) => hits.length
  ? hits.map(h => `${question}: ${h.where} (${h.name === question ? "" : `as ${h.name}, `}${h.file})`).join("\n")
  : `${question}: not known${similar.length ? `, but similar to ${similar.slice(0, 5).join(", ")}` : ""}`;

// ── Main ──────────────────────────────────────────────────────────────────────

const str = { type: "string" };
const bool = { type: "boolean" };
const OPTIONS = {
  state: str, sector: str, size: str, type: str, city: str, text: str, new: bool,
  fields: str, count: str, limit: str, json: bool, show: str, known: bool, help: bool,
};

function main() {
  const { values: opt, positionals } = parseArgs({ options: OPTIONS, allowPositionals: true });
  if (opt.help || !process.argv[2]) {
    const header = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(2);
    return console.log(header.slice(0, header.findIndex(l => l.startsWith("// ──"))).map(l => l.replace(/^\/\/ ?/, "")).join("\n"));
  }
  if (positionals.length && !opt.known) throw new Error(`"${positionals[0]}" needs an option in front: --text, --show or --known`);

  const files = loadFiles();
  if (opt.known) {
    if (!positionals.length) throw new Error('--known needs a name, website or register entry');
    const index = knownIndex(files, loadReview(), loadSeen());
    return console.log(positionals.map(q => renderLookUp(q, lookUp(q, index))).join("\n"));
  }

  if (opt.show) {
    const review = loadReview();
    const all = [...files, { file: REVIEW_FILE, entries: [...review.rejected, ...review.leads] }]
      .flatMap(({ file, entries }) => entries.map(e => ({ name: e.name, file })));
    const wanted = normName(opt.show);
    const hits = all.filter(e => normName(e.name) === wanted);
    if (!hits.length) {
      const near = all.filter(e => normName(e.name).includes(wanted)).map(e => e.name);
      throw new Error(`no entry called "${opt.show}"${near.length ? `. Did you mean: ${near.slice(0, 10).join(", ")}` : ""}`);
    }
    for (const { name, file } of hits) {
      const { line, text } = findInSource(readFileSync(join(ROOT, file), "utf8"), name);
      console.log(`${file}:${line}\n${text}`);
    }
    return;
  }

  const entries = withDerived(files);
  const found = select(entries, opt);
  if (opt.count) {
    checkFields(entries, [opt.count]);
    return console.log(renderCount(found, opt.count));
  }
  const fields = opt.fields ? opt.fields.split(",").map(f => f.trim()) : DEFAULT_FIELDS;
  checkFields(entries, fields);
  const limit = opt.limit === undefined ? DEFAULT_LIMIT : +opt.limit;
  if (!Number.isInteger(limit) || limit < 1) throw new Error("--limit needs a whole number above 0");
  if (opt.json) {
    console.log(JSON.stringify(found.slice(0, limit).map(e => Object.fromEntries(fields.map(f => [f, e[f]])))));
    if (found.length > limit) console.error(`… ${found.length - limit} more of ${found.length}: use --limit ${found.length}`);
    return;
  }
  console.log(renderList(found, fields, limit));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) {
    console.error(`✗ ${e.message}`);
    process.exit(2);
  }
}
