// The query command, tested on a small made-up dataset. One test reads the real files,
// to prove that an entry's source text can be found in each of them.
//
//   node --test scripts/*.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NEW_FILE, REVIEW_FILE, ROOT, SEEN_FILE, loadFiles, loadReview } from "./lib/data.mjs";
import { checkFields, findInSource, knownIndex, lookUp, renderCount, renderList, select, withDerived } from "./query.mjs";

const THIS_YEAR = new Date().getUTCFullYear();
const FILES = [
  { file: "data/companies/startup.js", entries: [
    { name: "Greifwerk", city: "Darmstadt", state: "hesse", sector: "robotics", size: "startup", description: "Grippers for warehouses.", website: "https://www.greifwerk.example/de" },
    { name: "Feldblick", city: "Bonn", state: "nrw", sector: "agriculture", size: "startup", description: "Drones that find weeds.", website: "https://feldblick.example" },
  ] },
  { file: NEW_FILE, entries: [
    { name: "Neuwerk", city: "Bonn", state: "nrw", sector: "robotics", size: "mid", description: "Robots that weld.", website: "https://neuwerk.example",
      legalName: "NW Robotik GmbH", register: "Amtsgericht Bonn HRB 900 B", registered: `${THIS_YEAR - 1}-06-01`, status: "active" },
  ] },
  { file: "data/institutes.js", entries: [
    { name: "Uni Beispiel — Robot Lab", city: "Bonn", state: "nrw", sector: "robotics", size: "startup", description: "Teaches robots to walk.", website: "https://lab.example" },
  ] },
];
const ENTRIES = withDerived(FILES);
const names = (filters) => select(ENTRIES, filters).map(e => e.name);

test("filters narrow the list, and combine", () => {
  assert.equal(names().length, 4);
  assert.deepEqual(names({ state: "nrw", sector: "robotics" }), ["Neuwerk", "Uni Beispiel — Robot Lab"]);
  assert.deepEqual(names({ state: "NRW, hesse", sector: "robotics", type: "company" }), ["Greifwerk", "Neuwerk"]);
  assert.deepEqual(names({ city: "darm" }), ["Greifwerk"]);
  assert.deepEqual(names({ text: "robots WELD" }), ["Neuwerk"], "every word has to appear");
  assert.deepEqual(names({ new: true }), ["Neuwerk"]);
  assert.deepEqual(names({ type: "institute" }), ["Uni Beispiel — Robot Lab"]);
});

test("a value or field that does not exist is an error that lists the valid ones", () => {
  assert.throws(() => select(ENTRIES, { state: "bayern" }), /unknown state "bayern"\. Use one of: hesse, nrw/);
  assert.throws(() => select(ENTRIES, { sector: "" }), /unknown sector/);
  assert.throws(() => checkFields(ENTRIES, ["name", "nme"]), /unknown field "nme"/);
  assert.doesNotThrow(() => checkFields(ENTRIES, ["registered", "host"]), "a field only some entries have is valid");
});

test("a list says what its limit left out", () => {
  const cut = renderList(ENTRIES, ["name", "registered"], 2).split("\n");
  assert.deepEqual(cut.slice(0, 2), ["name | registered", "Greifwerk | –"]);
  assert.match(cut.at(-1), /2 more of 4.*--limit 4/);
  assert.match(renderList(ENTRIES, ["name"], 40), /\n4 entries$/);
  assert.equal(renderList([], ["name"], 40), "0 entries");
  assert.equal(renderCount(ENTRIES, "state"), "nrw: 3\nhesse: 1\ntotal: 4");
});

const REVIEW = {
  reasons: { "before-window": "Registered too early." },
  rejected: [{ name: "Altwerk", reason: "before-window", checked: "2026-10-05", legalName: "Altwerk UG", register: "Amtsgericht Bonn HRB 5" }],
  leads: [{ name: "Vielleicht", note: "imprint missing", website: "https://vielleicht.example" }],
};
const SEEN = { seen: [
  { name: "Vielleicht", host: "vielleicht.example", found: "2026-11-07", outcome: "proposed" },
  { name: "Gesehen", host: "gesehen.example", found: "2026-11-07", outcome: "an investor" },
] };
const INDEX = knownIndex(FILES, REVIEW, SEEN);
const where = (q) => lookUp(q, INDEX).hits.map(h => [h.where, h.file]);

test("known: by name, legal name, website and register entry", () => {
  for (const q of ["neuwerk", "NW Robotik", "https://www.neuwerk.example/impressum", "neuwerk.example", "Amtsgericht Bonn HRB 900"])
    assert.deepEqual(where(q), [["on the map", NEW_FILE]], q);
});

test("known: each list answers with its reason, and the seen file only where nothing else does", () => {
  assert.deepEqual(where("Altwerk UG"), [["rejected 2026-10-05: Registered too early.", REVIEW_FILE]]);
  assert.deepEqual(where("Vielleicht"), [["lead, not checked yet: imprint missing", REVIEW_FILE]]);
  assert.deepEqual(where("gesehen.example"), [["seen 2026-11-07: an investor", SEEN_FILE]]);
});

test("known: a name nobody has looked at, with a hint where one is close", () => {
  assert.deepEqual(lookUp("Unbekannt", INDEX), { hits: [], similar: [] });
  assert.deepEqual(lookUp("Neuwerk Systems", INDEX), { hits: [], similar: ["Neuwerk"] });
});

test("every entry's source text can be found in its own file", () => {
  const review = loadReview();
  const files = [...loadFiles(), { file: REVIEW_FILE, entries: [...review.rejected, ...review.leads] }];
  for (const { file, entries } of files) {
    const src = readFileSync(join(ROOT, file), "utf8");
    for (const e of entries) {
      const found = findInSource(src, e.name);
      assert.ok(found, `${file}: ${e.name}`);
      assert.deepEqual(new Function(`return [${found.text}][0]`)(), e, `${file}:${found.line} ${e.name}`);
    }
  }
});
