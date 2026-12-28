#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// The companies near one city as CSV, nearest first: a list to invite people from.
// Offline, changes nothing.
//
//   node scripts/export-nearby.mjs --city bonn --km 50
//   node scripts/export-nearby.mjs --city bonn --km 50 --sectors robotics,industrial,agriculture > nearby.csv
//
// Options   --city     a city from the map's distance picker (default: Bonn)
//           --km       the radius, as the crow flies (default: 50)
//           --sectors  several values with commas (default: all)
//           --type     company, institute, or both with a comma (default: company)
//
// The CSV goes to the terminal, or into a file with `>`. A company the map marks as
// inactive is left out.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { NATIONAL_FILE, ROOT, evaluate, loadFiles } from "./lib/data.mjs";
import { select, withDerived } from "./query.mjs";

export const COLUMNS = ["name", "city", "sector", "size", "website", "distance_km"];

const source = (file) => readFileSync(join(ROOT, file), "utf8");

// The page's own distance code, so the CSV and the map agree on every number. Like the
// pages, js/common.js needs data/national.js first.
export const haversine = evaluate(`${source(NATIONAL_FILE)}\n${source("js/common.js")}`, "haversine");

// The cities of the page's distance picker. js/app.js needs a browser to run, so only
// the list is read from it.
export function loadCities(src = source("js/app.js")) {
  const found = /const UNIVERSITY_CITIES = \[[\s\S]*?\n\];/.exec(src);
  if (!found) throw new Error("js/app.js: could not find UNIVERSITY_CITIES");
  return evaluate(found[0], "UNIVERSITY_CITIES");
}

export function findCity(cities, name) {
  const city = cities.find(c => c.name.toLowerCase() === name.trim().toLowerCase());
  if (!city) throw new Error(`unknown city "${name}". Use one of: ${cities.map(c => c.name).join(", ")}`);
  return city;
}

export const nearby = (entries, { lat, lng }, km) => entries
  .filter(e => e.status !== "inactive")
  .map(e => ({ ...e, exact: haversine(e.lat, e.lng, lat, lng) }))
  .filter(e => e.exact <= km)
  .sort((a, b) => a.exact - b.exact || a.name.localeCompare(b.name))
  .map(({ exact, ...e }) => ({ ...e, distance_km: Math.round(exact) }));

const cell = (v) => /[",\r\n]/.test(v ?? "") ? `"${v.replaceAll('"', '""')}"` : String(v ?? "");

export const toCsv = (rows) => [COLUMNS, ...rows.map(r => COLUMNS.map(c => r[c]))]
  .map(line => line.map(cell).join(",")).join("\n");

function main() {
  const str = (value) => ({ type: "string", default: value });
  const { values: opt } = parseArgs({ options: {
    city: str("Bonn"), km: str("50"), sectors: { type: "string" }, type: str("company"), help: { type: "boolean" },
  } });
  if (opt.help) {
    const header = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(2);
    return console.log(header.slice(0, header.findIndex(l => l.startsWith("// ──"))).map(l => l.replace(/^\/\/ ?/, "")).join("\n"));
  }
  const km = Number(opt.km);
  if (!(km > 0)) throw new Error("--km needs a number above 0");
  const city = findCity(loadCities(), opt.city);
  const rows = nearby(select(withDerived(loadFiles()), { sector: opt.sectors, type: opt.type }), city, km);
  console.log(toCsv(rows));
  console.error(`${rows.length} within ${km} km of ${city.name}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) {
    console.error(`✗ ${e.message}`);
    process.exit(2);
  }
}
