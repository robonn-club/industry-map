# Working in this repo as an AI agent

Ask the scripts, rather than reading the data files: one query costs a few hundred tokens,
and the files cost about 40,000. The site is plain HTML and JavaScript without a build step,
and its data are JS constants in `data/`.

## Commands answer most questions

| Question | Command |
|---|---|
| What is on the map about X? | `node scripts/query.mjs --state bavaria --sector robotics`, or `--text drones` |
| How many, by state, sector, size or type? | `node scripts/query.mjs --new --count state` |
| What does one entry say, and on which line? | `node scripts/query.mjs --show "Fuzzware"` |
| Do we already know this startup? | `node scripts/query.mjs --known "Interloom" franka.de` |
| Is this company new enough? | `node scripts/find-startups.mjs --check fuzzware.io` (reads its imprint and register page) |
| Is the data valid? Do the rules still hold? | `node scripts/validate.mjs` and `npm test` |
| How complete is the Startups page? | `node scripts/new-startups.mjs` |

## Files to search, not to read whole

`data/geo/`, `data/companies/`, `data/institutes.js`, `js/pixel-sprites.js` and
`package-lock.json`. To edit an entry, take its line number from `--show` and read only that part.

## Sections to open for a task

- Add a company or institute: `CONTRIBUTING.md`, *Add a company* and *Field reference*.
- Add or reject a startup (NRW only): `NEW-STARTUPS.md`, *How entries are collected and checked*.
- Look for a new data source: `NEW-STARTUPS.md`, *Sources*. It lists what was already tried.
- Change a page: `DEVELOPING.md`, *Project structure* and *Map & boundaries*.
- Change a script: its section in `scripts/README.md`.

## Rules

- Run `node scripts/validate.mjs` and `npm test` before you hand over.
- Follow robots.txt, and never change the User-Agent to get past a block. deutsche-startups.de,
  companyhouse.de and unternehmen24.info bar AI agents. Never automate the Handelsregister portal.
- Record company facts only: no names of founders or managing directors, no contact details.
- Leave a field empty when no source states its value, and never infer a founding year.
- Leave commits to the maintainers: suggest the message and the commands.
