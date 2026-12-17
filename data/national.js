// The national baseline the Startups page is measured against: startup foundings in
// Germany, all sectors, as Startup-Verband and startupdetector count them. All three pages
// load it. Update it each time the report series publishes a new half-year (January and
// July); scripts/new-startups.mjs warns when it goes stale. Method: NEW-STARTUPS.md.

const NATIONAL = {
  source: "Startup-Verband and startupdetector, “Next Generation – Startup-Neugründungen in Deutschland”, January–June 2026",
  url: "https://startupverband.de/media/file/rs-nextgenerationstartupneugruendungenh12026",
  published: "2026-07",
  definition: "New entries in German commercial registers, screened by hand for an innovative product and/or strong growth potential; about 3% of all new entries qualify. Counted when registered, all sectors.",
  // Startup foundings per half-year, all sectors (report chart, page 3).
  halfYears: {
    "2023-H1": 1111,
    "2023-H2": 1201,
    "2024-H1": 1384,
    "2024-H2": 1382,
    "2025-H1": 1557,
    "2025-H2": 2011,
    "2026-H1": 3053
  },
  // Startup foundings per Bundesland in the latest half-year (page 5).
  states: {
    bavaria: 626,
    nrw: 539,
    berlin: 429,
    bw: 377,
    hesse: 270,
    hamburg: 212,
    lower_saxony: 175,
    saxony: 95,
    brandenburg: 80,
    rhineland_palatinate: 76,
    schleswig_holstein: 75,
    bremen: 23,
    saarland: 21,
    saxony_anhalt: 20,
    thuringia: 18,
    mv: 17
  },
  // The report's own top-10 sectors for the latest half-year (page 10). They are
  // not the map's seven domains, so they are context, not a denominator.
  sectorsH1: {
    Software: 844,
    Medicine: 274,
    Food: 181,
    Media: 138,
    Education: 136,
    Industry: 128,
    Advertising: 120,
    Finance: 114,
    HR: 108,
    eCommerce: 108
  },
  aiShareH1: 0.34
};
