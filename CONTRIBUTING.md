# Contributing

The map is only as good as its data, and you can improve it without writing code: **add a
company or research institute** as one entry in a data file.

## Add a company

Open the file in [`data/companies/`](data/companies/) that matches the company's size
(`global.js`, `big.js`, `mid.js`, or `startup.js`), copy an existing entry, and paste it into the
right sector block. An NRW company founded in the last three years goes in `new-startups.js`
instead, with its evidence: see [Add a new startup](#add-a-new-startup).

```js
{
  name: "Example Robotics", city: "Munich", state: "bavaria",
  lat: 48.1374, lng: 11.5755,
  sector: "robotics", size: "mid", founded: 2015,
  description: "One concise sentence on what they build.",
  website: "https://example.com"
},
```

## Add a new startup

A tech startup founded in North Rhine-Westphalia (NRW) in the last three years goes in
[`data/companies/new-startups.js`](data/companies/new-startups.js), whatever its size. That file
feeds the **Startups** page ([`startups.html`](startups.html)). Its entries carry more than a
regular one, because anyone should be able to check the claim "founded in the last three years".
A startup from another state goes in the file for its size, like any other company.

```js
{
  name: "Example Robotics", city: "Bonn", state: "nrw",
  lat: 50.7374, lng: 7.0982,
  address: "Musterstraße 1, 53111 Bonn",             // from the company's imprint
  sector: "robotics", size: "startup", founded: 2025, // founded only if a source says so
  description: "One concise sentence on what they build.",
  website: "https://example.com",
  legalName: "Example Robotics GmbH",
  register: "Amtsgericht Bonn HRB 12345",            // at an NRW court
  registered: "2025-03-14",                           // first entry in the commercial register
  status: "active", verified: "2026-10-05",           // the day you checked all of this
  sources: [
    { type: "register",  url: "https://www.northdata.de/…", note: "First entry 2025-03-14, Amtsgericht Bonn HRB 12345" },
    { type: "company",   url: "https://example.com/impressum", note: "Imprint names Example Robotics GmbH" },
    { type: "press",     url: "https://…", note: "Founded 2025; €2M pre-seed" },
  ],
},
```

Read **[NEW-STARTUPS.md](NEW-STARTUPS.md)** before you add one. It defines a tech startup, explains
why the window runs on the register date rather than the founding year, and sets out the five-step
check. In short: an NRW court must hold the register entry, the entry must fall in the last three
years, the company's own imprint must name the same legal entity, and one independent source (press,
university, investor) must confirm what the company does. If a startup fails a step, add it with the
reason to the `rejected` list in [`new-startups.review.js`](data/companies/new-startups.review.js),
so nobody checks it again.

Looking for somewhere to start? Every two weeks the finder opens a pull request, *New startups to
review*, with new NRW names and most of the legwork done. Checking those is
the quickest way to help: see [New names every two weeks](NEW-STARTUPS.md#new-names-every-two-weeks).

**Never copy personal data from the register.** The register lists managing directors and
founders; record only facts about the company.

## Add a research institute

Use the same fields in [`data/institutes.js`](data/institutes.js), with two differences you might
not expect:

- **`sector` is the domain the group works in** (`robotics`, `ai_ml`, …), as for a company.
  There is no `research` sector: an entry in this file is an institute, and the map shows that
  as the **Type** filter. (Tagging every lab `research` once made "Robotics" hide DLR,
  Fraunhofer IPA, DFKI and the Bonn labs.)
- **`size` is the headcount of the group, not of its parent university.** A named professor's
  chair is almost always `startup` (<100), even at a huge university. The marker's radius shows
  size, so a 25-person lab that inherited its university's size was drawn as large as a mid-cap
  firm.

## Field reference

| Field | Values |
|-------|--------|
| `sector` | `robotics` · `automotive` · `ai_ml` · `industrial` · `software` · `defense` · `agriculture` |
| `size` | `startup` (<100) · `mid` (100–1000) · `big` (1000–5000) · `global` (5000+) |
| `state` | `bw` `bavaria` `berlin` `brandenburg` `bremen` `hamburg` `hesse` `mv` `lower_saxony` `nrw` `rhineland_palatinate` `saarland` `saxony` `saxony_anhalt` `schleswig_holstein` `thuringia` |
| `lat` / `lng` | Decimal coordinates (look them up on a map; ~4 decimals is plenty) |
| `description` | One sentence, factual, no marketing fluff |
| `founded` | Optional. Include it when a source states it; **leave it out rather than guessing** |

## Guidelines

- **Real, verifiable companies only.** Give the official `website` on the organisation's own
  domain, not a LinkedIn or Crunchbase page. The link is what the map is for, and a script checks
  it automatically.
- **Leave uncertain fields out.** `founded` and `address` are optional: a missing value is honest,
  an invented one quietly corrupts the dataset.
- **Don't imply that someone is hiring.** A description says what an organisation works on; the
  roles link is a search, not a claim that a position is open.
- **No duplicates.** Search the file first.
- **One sentence** per description.
- Put the entry under the matching sector comment, so the file stays tidy.

## Editing the map boundaries

The files in [`data/geo/`](data/geo/) (`germany.js`, `bundeslaender.js`) are
**generated, so don't edit them by hand.** The build makes them from the pristine source in
`data/geo/src/`:

```bash
npm install
npm run build:geo
```

`scripts/build-geo.mjs` simplifies the Bundesländer and derives the national outline as their
exact dissolve (one shared topology), so the borders always match. To change a border, edit
`data/geo/src/` and rebuild.

## Submitting

1. Fork the repo and create a branch.
2. Add your entry, and open `index.html` locally to check that it appears.
3. If you changed data, run the checks:
   ```bash
   node scripts/validate.mjs              # fields, codes, duplicates, coordinates
   node scripts/check-links.mjs --changed # the URLs you added actually resolve
   node scripts/new-startups.mjs          # only if you touched new-startups*.js: coverage now
   npm run build:geo                      # only if you touched data/geo/src/
   ```
4. Open a pull request that says what you added.

CI runs the first two checks on every pull request, so a broken entry or a dead link fails before
review. A weekly job also sweeps every link on the map and collects the dead ones in a single
issue: see [scripts/README.md](scripts/README.md).

## Recognition

Everyone who contributes appears in the **[Contributors](README.md#contributors)** image in the
README, as an avatar linked to their GitHub profile. The image updates itself from the commit
history, so you appear once your pull request is merged. One company is enough; you don't have to
write code.
