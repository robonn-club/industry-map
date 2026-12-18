// Startup foundings in Germany and in NRW, all sectors, as Startup-Verband and
// startupdetector count them. The Startups page measures its list against `nrw`, and the
// map's region panel shows `states`. All three pages load this file. Update it each time
// the report series publishes a new half-year (January and July); scripts/new-startups.mjs
// warns when it goes stale. Method: NEW-STARTUPS.md.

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
  // NRW's foundings over time, the denominator for the Startups page. The reports give NRW
  // per year up to 2025 and per half-year since. Add each new report as its own key
  // ("2026-H2", then "2027-H1" …): every period is prorated to the three-year window.
  nrw: {
    source: "Startup-Verband and startupdetector, “Next Generation” reports for 2024, 2025 and January–June 2026",
    url: "https://startupverband.de/fileadmin/startupverband/mediaarchiv/research/Next_Generation_Report/Next_Generation_Startup-Neugruendungen_in_Deutschland_Jan_25_-_Dez_25.pdf",
    periods: {
      "2023": 413,       // 2024 report, page 4 (in brackets)
      "2024": 494,       // 2024 report, page 4; 2025 report, page 4 (in brackets)
      "2025": 658,       // 2025 report, page 4
      "2026-H1": 539     // January–June 2026 report, page 5 (= states.nrw)
    }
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
