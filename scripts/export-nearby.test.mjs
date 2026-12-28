// The export of companies near a city, tested on a small made-up dataset. The city list
// and the distance code come from the page's own files, so two tests read those.
//
//   node --test scripts/*.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { COLUMNS, findCity, haversine, loadCities, nearby, toCsv } from "./export-nearby.mjs";

const BONN = { lat: 50.7374, lng: 7.0982 };
const entry = (name, lat, lng, more = {}) =>
  ({ name, lat, lng, city: "Bonn", sector: "robotics", size: "startup", website: "https://a.example", ...more });

test("the cities come from the map's distance picker", () => {
  const cities = loadCities();
  assert.equal(findCity(cities, " bonn ").name, "Bonn");
  assert.throws(() => findCity(cities, "Bon"), /unknown city "Bon".*Bonn, /);
  assert.throws(() => loadCities("const OTHER = [];"), /UNIVERSITY_CITIES/);
});

test("the distance is the page's own", () => {
  assert.equal(Math.round(haversine(BONN.lat, BONN.lng, 50.9375, 6.9603)), 24, "Bonn to Cologne");
});

test("nearest first, inside the radius, without inactive companies", () => {
  const rows = nearby([
    entry("Far", 52.52, 13.405),
    entry("Cologne", 50.9375, 6.9603),
    entry("Closed", 50.7374, 7.0982, { status: "inactive" }),
    entry("Here", 50.7374, 7.0982),
  ], BONN, 50);
  assert.deepEqual(rows.map(r => [r.name, r.distance_km]), [["Here", 0], ["Cologne", 24]]);
  assert.deepEqual(nearby([entry("Cologne", 50.9375, 6.9603)], BONN, 24), [], "24.3 km is outside 24 km");
});

test("the CSV quotes a comma or a quotation mark, and leaves a missing value empty", () => {
  const csv = toCsv([{ ...entry('Arm, Bein & "Co"', 0, 0), website: undefined, distance_km: 3 }]);
  assert.deepEqual(csv.split("\n"), [COLUMNS.join(","), '"Arm, Bein & ""Co""",Bonn,robotics,startup,,3']);
});
