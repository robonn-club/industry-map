#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// The startup finder: propose leads for the Startups page, every two weeks.
//
//   node scripts/find-startups.mjs                 show what would be proposed
//   node scripts/find-startups.mjs --write         add the proposals to the review file
//   node scripts/find-startups.mjs --report FILE   also write the summary to FILE
//   node scripts/find-startups.mjs --since DATE    look further back than LOOKBACK_DAYS
//   node scripts/find-startups.mjs --check URL...  read these companies' imprints and register
//                                                  pages only: one line each, nothing written
//
// It reads the startup press (SOURCES below), keeps the names that fall inside the
// map's seven domains, reads each company's own imprint for its legal entity and register
// number, keeps those registered in NRW (the Startups page covers NRW only), and looks up
// the first-entry date on a public mirror of the register. The "Find
// startups" workflow then opens one pull request for a person to review. A lead is only
// a name: nothing joins the list of startups until the five-step check in NEW-STARTUPS.md
// has been done. Everything proposed is remembered in new-startups.seen.json, so a lead
// deleted in review does not return.
//
// What it never does:
//   • Contact the commercial register, whose terms forbid automated retrieval, or North
//     Data. Where the mirror cannot settle a date, the lead says so and a person looks.
//   • Copy article text. Those paragraphs name founders; only company facts and a
//     link back to the article are kept.
//   • Read a page that robots.txt closes to it. Run by an AI agent, it obeys the rules
//     written for AI agents, because some sources allow scripts but not those.
//
// No dependencies. Node 18+ for global fetch; CI pins Node 22.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";
import {
  REVIEW_FILE, ROOT, SCOPE_STATE, SEEN_FILE, evaluate, isoDay, loadEntries, loadNrw, loadReview,
  loadSeen, windowStart as windowStartOn,
} from "./lib/data.mjs";

const LOOKBACK_DAYS = 35;   // longer than the gap between runs, so a failed run is caught up
const MAX_PROPOSALS = 20;   // what one review sitting can check; the rest wait for the next run
const TIMEOUT_MS = 15000;
const PAUSE_MS = 1000;      // between one company's site and the next
const TEXT_LIMIT = 700;     // how much of an article the scope words are matched against: its opening

const AGENT_NAME = "robonn-industry-map-finder";
const AGENT = `${AGENT_NAME}/1.0 (+https://github.com/robonn-club/industry-map)`;
// Claude Code sets CLAUDECODE. A site that closes itself to AI agents has closed itself
// to a session running this script, whatever the User-Agent header says.
const AI_AGENT = process.env.CLAUDECODE ? "Claude-User" : null;

const wordpress = (host, query = {}) => ({ api: `https://${host}/wp-json/wp/v2/posts`, query });

// Each source is a public WordPress API, read once per run. To follow another one, add
// it here. A source that lists companies under bold headings needs a reader like
// readColumn, and one that gives each startup its own post one like readProfile; for
// ordinary articles, readTitleLinks works as it is. `nrw` marks a source that covers NRW
// only, so a lead from it need not name a place.
//
// deutsche-startups.de's robots.txt allows ordinary clients, sets search=yes and
// ai-train=no, and names AI agents (Claude among them) as disallowed. See NEW-STARTUPS.md.
export const SOURCES = [
  // "5 neue Startups": founded in the last weeks and months, the newest names in the press.
  // National, so the imprint's register court decides which are NRW's.
  { label: "deutsche-startups.de, #Brandneu", ...wordpress("www.deutsche-startups.de", { tags: 1756 }), read: readColumn },
  // NRW's own. The state's deep-tech accelerator gives every startup a post when a batch
  // starts, about twice a year; the Founders Foundation (Bielefeld) writes about its startups
  // by name. Checked in December 2026 and left out: STARTPLATZ (Cologne) writes guides, not
  // startup news, and digitalHUB (Bonn), ruhr:HUB and Campus Start-ups NRW have no WordPress API.
  { label: "HIGH-TECH.NRW accelerator", ...wordpress("accelerator.high-tech.nrw"), read: readProfile, nrw: true },
  { label: "Founders Foundation", ...wordpress("foundersfoundation.de"), read: readTitleLinks },
  // Robotics and agriculture are what Robonn exists for; both write about the world, so
  // the search narrows them and the imprint decides what is really German.
  { label: "Robotics & Automation News", ...wordpress("roboticsandautomationnews.com", { search: "German startup" }), read: readTitleLinks },
  { label: "AgFunderNews", ...wordpress("agfundernews.com", { search: "Germany" }), read: readTitleLinks },
];

// ── Text ──────────────────────────────────────────────────────────────────────

const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", shy: "", ndash: "–", mdash: "—", copy: "©",
  auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", sect: "§", eacute: "é",
};
// Some sites store "ü" as "u" plus a separate accent, which cuts "Amtsgericht München" short
// at "Mu", so every text leaves here with one character per letter (NFC).
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, e) => {
  if (e[0] !== "#") return ENTITIES[e] ?? all;
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
}).normalize("NFC");

// One line of running text, from a fragment of an article.
export const inlineText = (html) =>
  decode(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

// A whole page as lines. An imprint's layout is its structure: the legal name sits on
// the lines above the postcode, so block elements have to stay line breaks.
export const pageText = (html) => decode(html
  .replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<br\s*\/?>|<\/(?:p|div|li|h[1-6]|tr|td|section|article|address|ul|ol|table|header|footer)>/gi, "\n")
  .replace(/<[^>]+>/g, " "))
  .replace(/[ \t ]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n").trim();

export const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
};

// Names compared without legal form or punctuation: "Foo GmbH" and "foo" are one company.
export const normName = (s) => String(s ?? "").toLowerCase()
  .replace(/\b(?:gmbh|ug|ag|se|kg|haftungsbeschränkt)\b|[()&.,]/g, " ").replace(/\s+/g, " ").trim();

// ── Reading the sources ───────────────────────────────────────────────────────

const NOT_A_COMPANY_SITE = /(?:^|\.)(?:linkedin|twitter|x|facebook|instagram|youtube|youtu|xing|tiktok|wikipedia|github|apple|google|medium|substack|bit|fraunhofer)\.[a-z.]+$/;

// A column that lists several startups: the post's title names them after a colon, and
// each has a bold heading with its paragraph below. Holding headings to the title's list
// leaves out the column's other bold text (adverts, job boards, photo credits).
export function readColumn(post) {
  const html = post.content.rendered;
  const title = inlineText(post.title.rendered);
  const listed = new Set(title.slice(title.indexOf(":") + 1).split(",").map(n => normName(n)).filter(Boolean));
  const out = [];
  for (const m of html.matchAll(/<strong>((?:(?!<\/strong>)[\s\S])*?)<\/strong>/g)) {
    const name = inlineText(m[1]);
    if (!listed.has(normName(name))) continue;
    const from = m.index + m[0].length;
    const next = html.indexOf("<strong", from);
    const body = html.slice(from, next === -1 ? html.length : next);
    const links = [...body.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)].map(l => l[1]);
    out.push({
      name,
      website: links.find(u => !NOT_A_COMPANY_SITE.test(hostOf(u))) ?? "",
      text: inlineText(body).slice(0, TEXT_LIMIT),
    });
  }
  return out;
}

// An ordinary article: a link to another site whose text also appears in the title is
// the company the article is about. "HydroMapper ist Schäden auf der Spur", with
// HydroMapper linked in the text, names one; links to investors and partners do not
// appear in the title, so they drop out.
export function readTitleLinks(post) {
  const title = inlineText(post.title.rendered);
  const own = hostOf(post.link);
  const text = inlineText(post.content.rendered).slice(0, TEXT_LIMIT);
  const found = new Map();
  for (const m of post.content.rendered.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const name = inlineText(m[2]);
    const host = hostOf(m[1]);
    if (name.length < 3 || name.length > 40 || !host || host === own || NOT_A_COMPANY_SITE.test(host)) continue;
    if (!title.toLowerCase().includes(name.toLowerCase())) continue;
    const key = normName(name);
    if (!found.has(key)) found.set(key, { name, website: m[1], text: `${title}. ${text}` });
  }
  return [...found.values()];
}

// A directory that gives each startup its own post: the title is its name, and the link
// called "Website" its site.
export function readProfile(post) {
  const name = inlineText(post.title.rendered);
  const html = post.content.rendered;
  const site = [...html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .find(m => /^website$/i.test(inlineText(m[2])) && !NOT_A_COMPANY_SITE.test(hostOf(m[1])));
  return [{ name, website: site?.[1] ?? "", text: inlineText(html).slice(0, TEXT_LIMIT) }];
}

// ── Is it in scope? ───────────────────────────────────────────────────────────
// Strong words are what Robonn exists for: robots, agriculture, energy, logistics, plus
// aerospace and defence. Weak ones (AI, software) fit half of all new startups, so they
// rank lower. Words that rule a startup out (NEW-STARTUPS.md, point 4) beat the weak
// words but not robots: a robot for hospitals is worth a person's look. The German nouns
// are matched case-sensitively, so the verb "steuern" (to control) is not a tax startup
// and "Preise" is not a "Reise".

const ROBOTICS = /robot|cobot|drohne|drone|\bAMRs?\b|autonome[rsn]? (?:fahr|system|maschin)|autonomous (?:vehicle|system|machine|mobile)/i;
const AEROSPACE_DEFENCE = /defen[cs]e|verteidigung|rüstung|raumfahrt|satellit|aerospace|luftfahrt|rakete|\bspace ?tech/i;
const OUT_OF_SCOPE = /\b(?:Fin|Insur|Health|Med|Bio|Food|Age|Prop|Legal|Ed|HR|Travel|Reg|Tax|Pet)Tech\b|\b(?:fintech|insurtech|healthtech|medtech|biotech|foodtech|proptech|legaltech|edtech)\b|Versicher|\bBank|Kredit|\bSteuer(?:n|berat\w*|erklär\w*|kanzlei\w*)?\b|Buchhaltung|Mietkaution|Krypto|Krankenh|\bPflege|Patient|Ärzt|\bArzt|Medizin|Gesundheit|Therap|Longevity|E-Commerce|Online-?[Ss]hop|Fashion|Kosmetik|Getränk|Lebensmittel|Nahrungsergänzung|Haustier|\bReise|Dating|Eltern|Kinder|\bSchule|Schüler|Lern-?App|Hochzeit|Immobilien|Recruiting|Bewerb|\balt[- ](?:meat|protein|dairy)|\bmeat\b|cultivated|\bprotein\b|ferment|\bpatient|clinical|\bcosmetics\b/;
const AGRICULTURE = /landwirt|agrar|\bagri|agtech|\backer|\bernte\b|\bfarmer|\bfarm(?:ing)?\b|gewächshaus|greenhouse|\bcrops?\b|\bsoil\b/i;
const ENERGY_LOGISTICS = /logisti[ks]|lieferkette|supply chain|fracht|freight|warehouse|lagerhal|energiewende|energiewirtschaft|energiemanagement|energieversorg|stromnetz|netzbetreiber|batterie|battery|photovoltaik|\bsolar|wärmepumpe|windkraft|windenergie|wasserstoff|hydrogen|\benergy\b/i;
const WEAK = [
  ["industrial", /deeptech|industrie|fertigung|produktion|maschinenbau|fabrik|sensor|halbleiter|\bchip|quanten|photonik|hardware|3d-druck|climatetech|cleantech|recycling/i],
  ["automotive", /mobilität|automotive|fahrzeug|ladeinfrastruktur|e-auto/i],
  ["ai_ml", /\bKI\b|künstliche[rn]? Intelligenz|\bAI\b|machine learning|sprachmodell/],
  ["software", /software|saas|plattform|cloud|cyber|it-sicherheit|angriffsfläche|open.source|entwickler|\bapi\b/i],
];

export function classify(text) {
  if (ROBOTICS.test(text)) return { sector: "robotics", strong: true };
  if (AEROSPACE_DEFENCE.test(text)) return { sector: "defense", strong: true };
  const out = text.match(OUT_OF_SCOPE);
  if (out) return { why: `out of scope ("${out[0]}")` };
  if (AGRICULTURE.test(text)) return { sector: "agriculture", strong: true };
  if (ENERGY_LOGISTICS.test(text)) return { sector: "industrial", strong: true };
  for (const [sector, words] of WEAK) if (words.test(text)) return { sector, strong: false };
  return { why: "no word from the map's domains" };
}

// ── What the article says about the company ───────────────────────────────────

const DEMONYMS = {
  Münchner: "München", Kölner: "Köln", Dresdner: "Dresden", Bremer: "Bremen", Hannoveraner: "Hannover",
  Hallenser: "Halle", Münsteraner: "Münster", Darmstädter: "Darmstadt", Karlsruher: "Karlsruhe",
  Aachener: "Aachen", Essener: "Essen",
};
const NOT_A_PLACE = /^(?:Sicht|Daten|Papier|Holz|Kunststoff|Deutschland|Europa|Erfahrung|Überzeugung|Leidenschaft|Liebe)$/;

// The imprint's city is the better answer; this one covers a site that cannot be read.
export function cityFromText(text) {
  const from = text.match(/\baus (St\. ?[A-ZÄÖÜ][\wäöüß-]+|[A-ZÄÖÜ][\wäöüß-]+(?: (?:am|an der|im|in der) [A-ZÄÖÜ][\wäöüß-]+)?)/);
  if (from && !NOT_A_PLACE.test(from[1])) return from[1];
  const adjective = text.match(/\b([A-ZÄÖÜ][a-zäöüß]+er) (?:Firma|Startup|Start-up|Jungfirma|Unternehmen|Jungunternehmen|[A-Z][a-z]*Tech)\b/);
  if (adjective) return DEMONYMS[adjective[1]] ?? adjective[1].slice(0, -2);
  return text.match(/\b([A-Z][a-zäöüß]+)-based\b/)?.[1] ?? "";
}

const FOREIGN_PLACE = /^(?:Wien|Graz|Linz|Innsbruck|Salzburg|Klagenfurt|Bregenz|Dornbirn|Zürich|Basel|Bern|Luzern|Lugano|Genf|Lausanne|St\. ?Gallen|St\. ?Moritz|Winterthur|Vaduz)$/;
const FOREIGN_WORD = /\b(?:Schweizer|(?:nieder|ober)?österreichische[sr]?|Grazer|Wiener|Linzer|Zürcher|Basler|Swiss|Austrian|British|Dutch|French|Finnish|Swedish|Danish|Norwegian|Estonian|American|UK-based|US-based)\s(?:\S+\s){0,3}?(?:Startup|Start-up|Firma|Jungfirma|Unternehmen|startup|company|[A-Z][a-z]*Tech|[a-z]+tech)\b|\baus (?:St\. )?[^.,]{2,30} in (?:Österreich|der Schweiz)\b/;
export const soundsForeign = (text) => FOREIGN_WORD.test(text) || FOREIGN_PLACE.test(cityFromText(text));

// Only a year the article itself states. It can rule a startup out (NEW-STARTUPS.md,
// Dates), and it is never used to rule one in.
export function statedFounding(text) {
  const m = text.match(/(?:gegründet|founded|established)\D{0,20}((?:19|20)\d\d)|((?:19|20)\d\d)\s+(?:gegründet|founded|ins Leben gerufen)/i);
  return m ? +(m[1] ?? m[2]) : null;
}

// Investors, events and other links that are not the company an article is about.
const NOT_A_STARTUP = /\b(?:Ventures?|Capital|Partners|Summit|Conference|Awards?|Inkubator|Incubator|Accelerator|Kanzlei|Fund)\b/i;

// ── The imprint ───────────────────────────────────────────────────────────────

// Some imprints write the number in groups: "HRB 23 11 06". Read only up to the first gap, it
// would look like a very old company and be left out.
const REGISTER_NUMBER = /\b(HR ?[AB]|GnR)\b[\s.:#\-–]*(?:Nr\.?|Nummer|No\.?|Number)?[\s.:#]*(\d{1,3}(?:[ .]\d{2,3}){1,2}(?!\d)|\d{2,7})(?: (B|P|CB|FF|NP|HL|KI|FL|PI|HB)\b)?/;
const REGISTER_NUMBER_WORDED = /\b(?:Handelsregister|Register)[- ]?(?:nummer|nr\.?|number|no\.?)[\s.:#]*(?:HRB[\s.:#]*)?(\d{3,7})\b/i;
const COURT_WORDS = "Amtsgerichts?|Registergerichts?|Handelsregister|Register ?[Cc]ourt|Registry [Cc]ourt|Registration [Cc]ourt|Court of [Rr]egist\\w+|Local [Cc]ourt|District [Cc]ourt";
const COURT_NAME = "(?:Bad )?[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)?(?: ?\\([A-ZÄÖÜ][a-zäöüß]+\\)| (?:am|an der|im|in der) [A-ZÄÖÜ][a-zäöüß]+)?";
const COURT = new RegExp(`\\b(?:${COURT_WORDS})\\b[\\s:.,\\-–]*(?:(?:des|of|at|in|beim|am|Amtsgerichts?|Local [Cc]ourt|District [Cc]ourt)\\s+)*(${COURT_NAME})`, "g");
const COURT_SHORT = new RegExp(`\\bAG (${COURT_NAME})`, "g");
const NOT_A_COURT = /^(?:Register|Handelsregister|Eintragung|Eintrag|Nummer|Number|Deutschland|Germany|Sitz|Commercial|Local|District|Court|Registry)|str(?:\.|aße)?$/;
const LEGAL_FORM = "(?:gGmbH|GmbH(?: ?& ?Co\\.? ?KG)?|UG(?: ?\\(haftungsbeschränkt\\))?(?: ?& ?Co\\.? ?KG)?|AG|SE|KG|OHG|eG)";
const PLACE_WORD = "[A-ZÄÖÜ][a-zäöüß.\\-]+";
const PLACE = new RegExp(`\\b(\\d{5})[ \\u00a0]+(${PLACE_WORD}(?: (?:am|an der|im|in der|ob der|bei|vor der|\\([A-ZÄÖÜ][a-zäöüß. ]+\\)|${PLACE_WORD}))*)`, "g");
const NOT_PLACE_ANYMORE = /\s(?:Deutschland|Germany|Telefon|Tel\.?|Phone|Fon|Fax|Mail|E-Mail|Email|Vertreten|Geschäftsführ\S*|USt\S*|Umsatzsteuer\S*|Register\S*|Handelsregister|Amtsgericht|Kontakt|Contact|Sitz|Web|Website).*$/;
const TEMPLATE = /Musterstadt|Mustermann|Musterfirma|Musterstra(?:ß|ss)e|\bHR[AB] ?12345(?:6)?\b|lorem ipsum/i;
const FOREIGN_IMPRINT = /\bFirmenbuch|\bFN ?\d{3,}|\bATU ?\d{6,}|\bCHE[- ]?\d{3}|Handelsregister des Kantons|Companies House|\bDelaware\b|\bO[ÜU]\b|\bS\.r\.l\.|\bB\.V\.|\bLLC\b|\bLtd\b/;
const LOOKS_LIKE_IMPRINT = /impressum|imprint|legal notice|angaben gemäß|§ ?5 (?:TMG|DDG)|handelsregister|registergericht|commercial register/i;

// How the register's own court names are written in our data.
const COURT_SPELLING = {
  munich: "München", muenchen: "München", cologne: "Köln", koeln: "Köln", nuremberg: "Nürnberg", nuernberg: "Nürnberg",
  duesseldorf: "Düsseldorf", hanover: "Hannover", frankfurt: "Frankfurt am Main", ludwigshafen: "Ludwigshafen am Rhein",
};
export function normaliseCourt(raw) {
  const name = raw.replace(/\s+/g, " ").trim();
  if (/charlottenburg|^berlin/i.test(name)) return "Charlottenburg (Berlin)";
  return COURT_SPELLING[name.toLowerCase()] ?? name;
}

// The court named closest to the register number, if any is.
function courtNear(text, at) {
  const start = Math.max(0, at - 200);
  const part = text.slice(start, at + 200);
  const hits = [
    ...[...part.matchAll(COURT)].map(m => ({ name: m[1], dist: Math.abs(start + m.index - at) })),
    ...[...part.matchAll(COURT_SHORT)].map(m => ({ name: m[1], dist: Math.abs(start + m.index - at) }))
      .filter(h => h.dist <= 40),
  ].filter(h => !NOT_A_COURT.test(h.name));
  return hits.sort((a, b) => a.dist - b.dist)[0]?.name ?? "";
}

function legalNameFrom(lines, placeLine) {
  const tail = new RegExp(`^(.{2,70}?\\s${LEGAL_FORM})(?=$|[\\s,;|(])`);
  const clean = (line) => line
    .replace(/^.*(?:©|\bcopyright\b|\bder |\bdes |\bfor |\bby |\bc\/o |[:|—–])\s*/i, "")
    .replace(/^(?:\d{4}|\d+\.)\s+/, "").trim();
  // The name sits just above the address; the rest of the page is the fallback.
  const near = placeLine < 0 ? [] : lines.slice(Math.max(0, placeLine - 4), placeLine + 1).reverse();
  for (const line of [...near, ...lines]) {
    const m = clean(line).match(tail);
    if (m && m[1].split(/\s+/).length <= 7) return m[1];
  }
  return "";
}

// Company facts only: legal name, register entry, city. An imprint also names the
// managing directors, and nothing here reads or returns that.
export function parseImprint(text) {
  if (TEMPLATE.test(text)) return { problem: "the imprint is still a template" };
  const out = {};
  const lines = text.split("\n").map(s => s.trim()).filter(Boolean);

  const reg = text.match(REGISTER_NUMBER);
  const worded = reg ? null : text.match(REGISTER_NUMBER_WORDED);
  if (reg || worded) {
    const hit = reg ?? worded;
    out.number = reg ? `${reg[1].replace(/\s/g, "").toUpperCase().replace("GNR", "GnR")} ${reg[2].replace(/\D/g, "")}${reg[3] ? ` ${reg[3]}` : ""}` : `HRB ${worded[1]}`;
    // A "B" after the number is how only Charlottenburg writes it, court named or not.
    const court = courtNear(text, hit.index) || (reg?.[3] === "B" ? "Berlin" : "");
    if (court) out.register = `Amtsgericht ${normaliseCourt(court)} ${out.number}`;
  }

  let placeLine = -1;
  for (const m of text.matchAll(PLACE)) {
    const city = m[2].replace(NOT_PLACE_ANYMORE, "").trim();
    if (/\bStr\.|stra(?:ß|ss)e|\bWeg$|\bAllee$/i.test(m[2]) || city.length < 2) continue;
    out.city = city;
    placeLine = lines.findIndex(l => l.includes(m[1]));
    break;
  }
  const legalName = legalNameFrom(lines, placeLine);
  if (legalName) out.legalName = legalName;

  if (!out.number) {
    if (FOREIGN_IMPRINT.test(text)) out.foreign = true;
    else if (/\bi\. ?G\.|in Gründung/.test(text)) out.problem = "the imprint says it is not registered yet";
    else out.problem = "no register number in the imprint";
  } else if (!out.register) {
    out.problem = `${out.number} in the imprint, but no court`;
  }
  return out;
}

// Register numbers run in order within a court, so a number below one known to predate
// the window predates it too. Numbers near the edge can run a few weeks out of order
// (Charlottenburg does), so one above any known number inside the window is left alone.
// A company that moved seat gets a high number at its new court, so it counts at the court
// it came from (`movedFrom`), where its number and its first-entry date belong together.
const registerParts = (register) => {
  const m = String(register ?? "").match(/^Amtsgericht (.+?) (HRB|HRA|GnR|PR|VR) (\d+)/);
  return m ? { court: m[1], kind: m[2], number: +m[3] } : null;
};
export const registerKey = (register) => register.replace(/ [A-Z]{1,2}$/, "");
export function olderThanWindow(register, known, windowStart) {
  const me = registerParts(register);
  if (!me) return null;
  let before = null;
  let inside = Infinity;
  for (const k of known) {
    const p = registerParts(k.movedFrom ?? k.register);
    if (!p || !k.registered || p.court !== me.court || p.kind !== me.kind) continue;
    if (k.registered >= windowStart) inside = Math.min(inside, p.number);
    else if (!before || p.number > before.number) before = { ...k, number: p.number };
  }
  return before && me.number <= before.number && me.number < inside ? before : null;
}

// ── robots.txt ────────────────────────────────────────────────────────────────

// The group for this agent if there is one, otherwise "*"; the longest matching rule
// wins, and a tie goes to Allow. A Content-Signal is a condition of access where a site
// sets one: this script builds a list of names and links, which is its "search" use.
export function robotsAllow(robotsTxt, path, agent, refusedSignal = /\bsearch=no\b/) {
  const groups = [];
  let group = null;
  let inAgents = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === "user-agent") {
      if (!inAgents) groups.push(group = { agents: [], rules: [], signals: [] });
      group.agents.push(m[2].toLowerCase());
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (!group) continue;
    if (key === "allow" || key === "disallow") group.rules.push({ allow: key === "allow", path: m[2] });
    if (key === "content-signal") group.signals.push(m[2]);
  }
  const own = groups.filter(g => g.agents.includes(agent.toLowerCase()));
  const chosen = own.length ? own : groups.filter(g => g.agents.includes("*"));
  if (chosen.some(g => g.signals.some(s => refusedSignal.test(s)))) return false;
  let best = null;
  for (const rule of chosen.flatMap(g => g.rules)) {
    if (!rule.path) continue; // an empty Disallow allows everything
    const pattern = rule.path.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    if (!new RegExp(`^${pattern}`).test(path)) continue;
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) best = rule;
  }
  return best ? best.allow : true;
}

// ── Fetching ──────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const robotsCache = new Map();

class RobotsClosed extends Error {}

async function mayRead(url) {
  const { origin, pathname, search } = new URL(url);
  if (!robotsCache.has(origin)) {
    let txt = "";
    try {
      const res = await fetch(`${origin}/robots.txt`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.ok) txt = await res.text();
      else await res.body?.cancel();
    } catch { /* no robots.txt to read: nothing is closed */ }
    robotsCache.set(origin, txt);
  }
  const txt = robotsCache.get(origin);
  return robotsAllow(txt, pathname + search, AI_AGENT ?? AGENT_NAME, AI_AGENT ? /\b(?:search|ai-input)=no\b/ : undefined);
}

async function get(url) {
  if (!await mayRead(url)) throw new RobotsClosed(`robots.txt does not allow ${AI_AGENT ?? AGENT_NAME}`);
  const res = await fetch(url, {
    headers: { "User-Agent": AGENT, Accept: "text/html,application/json;q=0.9,*/*;q=0.5", "Accept-Language": "de,en" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    await res.body?.cancel(); // without this Node holds the socket open
    throw new Error(`HTTP ${res.status}`);
  }
  return { url: res.url, body: await res.text() };
}

const IMPRINT_LINK = /impressum|imprint|legal[- ]?(?:notice|disclosure)|rechtliches|anbieterkennzeichnung/i;
const IMPRINT_PATHS = ["impressum", "imprint", "legal-notice", "de/impressum"];

export async function readImprint(website) {
  let home;
  try {
    home = await get(website);
  } catch (e) {
    return { problem: e instanceof RobotsClosed ? `the site's ${e.message}` : `the site could not be read (${e.message})` };
  }
  const linked = [...home.body.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]{0,200}?)<\/a>/gi)]
    .filter(m => IMPRINT_LINK.test(`${m[1]} ${m[2]}`) && !/privacy|datenschutz/i.test(m[1]))
    .map(m => { try { return new URL(m[1], home.url).href; } catch { return null; } })
    .filter(u => u?.startsWith("http"));
  const origin = new URL(home.url).origin;
  const tries = [...new Set([...linked, ...IMPRINT_PATHS.map(p => `${origin}/${p}`)])].slice(0, 4);
  for (const url of tries) {
    try {
      const page = await get(url);
      const text = pageText(page.body);
      if (text.length > 150 && LOOKS_LIKE_IMPRINT.test(text)) return { imprint: page.url, ...parseImprint(text) };
    } catch { /* try the next address */ }
    await sleep(300);
  }
  return { problem: "the imprint could not be read (probably drawn by JavaScript)" };
}

// ── The first-entry date ──────────────────────────────────────────────────────
// online-handelsregister.de has a public page per company, reached by court and number
// alone, and states the first entry in so many words. Checked against the entries we
// verified by hand: see NEW-STARTUPS.md. It is a mirror, not the register, and it has two
// traps, because its "Ersteintragung" is the first entry under this court and number:
//   • A company that moved seat. The page says "bisher ... Amtsgericht ... HRB ...", so the
//     old court is read too.
//   • A company converted from another legal form ("Umwandlung"). It existed before this
//     number did, so the date settles nothing and a person has to look.

const REGISTER_PAGES = "https://www.online-handelsregister.de/handelsregisterauszug";
const COURTS = {
  bw: "Freiburg, Mannheim, Stuttgart, Ulm",
  by: "Amberg, Ansbach, Aschaffenburg, Augsburg, Bamberg, Bayreuth, Coburg, Deggendorf, Fürth, Hof, Ingolstadt, Kempten, Landshut, Memmingen, München, Nürnberg, Passau, Regensburg, Schweinfurt, Straubing, Traunstein, Weiden, Würzburg",
  be: "Charlottenburg",
  br: "Cottbus, Frankfurt (Oder), Neuruppin, Potsdam",
  hb: "Bremen",
  hh: "Hamburg",
  he: "Bad Homburg, Darmstadt, Eschwege, Frankfurt am Main, Friedberg, Fritzlar, Fulda, Gießen, Hanau, Kassel, Korbach, Königstein, Limburg, Marburg, Offenbach, Wetzlar, Wiesbaden",
  mv: "Neubrandenburg, Rostock, Schwerin, Stralsund",
  ni: "Aurich, Braunschweig, Göttingen, Hannover, Hildesheim, Lüneburg, Oldenburg, Osnabrück, Stade, Tostedt, Walsrode",
  nw: "Aachen, Arnsberg, Bad Oeynhausen, Bielefeld, Bochum, Bonn, Coesfeld, Dortmund, Duisburg, Düren, Düsseldorf, Essen, Gelsenkirchen, Gütersloh, Hagen, Hamm, Iserlohn, Kleve, Köln, Krefeld, Lemgo, Mönchengladbach, Münster, Neuss, Paderborn, Recklinghausen, Siegburg, Siegen, Steinfurt, Wesel, Wuppertal",
  rp: "Bad Kreuznach, Kaiserslautern, Koblenz, Landau, Ludwigshafen am Rhein, Mainz, Montabaur, Wittlich, Zweibrücken",
  sl: "Saarbrücken",
  sn: "Chemnitz, Dresden, Leipzig",
  st: "Stendal",
  sh: "Flensburg, Kiel, Lübeck, Pinneberg",
  th: "Jena",
};
const COURT_STATE = new Map(Object.entries(COURTS).flatMap(([state, list]) => list.split(", ").map(c => [c, state])));
// These courts can write letters after the number, and the page's address then needs
// them, even where a source (or our own data) leaves them out.
const COURT_LETTERS = {
  Charlottenburg: "B", Potsdam: "P", Cottbus: "CB", "Frankfurt (Oder)": "FF", Neuruppin: "NP",
  Kiel: "KI", Lübeck: "HL", Flensburg: "FL", Pinneberg: "PI", Bremen: "HB",
};
const pathWord = (s) => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss").replace(/[() ]+/g, "-").replace(/-$/, "");

const parseRegister = (register) => String(register ?? "").match(/^Amtsgericht (.+?) (HRB|HRA|GnR) (\d+)/);

// The Startups page covers NRW only, and the register court is where the legal seat is.
// Returns the court when it is known and not NRW's; a court not in the list above, or no
// register at all, settles nothing, and the lead goes to a person.
export function outsideNrw(register) {
  const m = parseRegister(register);
  if (!m) return null;
  const court = m[1].replace(" (Berlin)", "").replace(/ \((?!Oder).*\)$/, "");
  const state = COURT_STATE.get(court);
  return state && state !== "nw" ? m[1] : null;
}

// Without a register court, a lead must at least name an NRW place, in its imprint or the
// article, or it is left out: the national sources write about startups everywhere.
const NRW_PLACES = new RegExp(`\\b(?:NRW|Nordrhein-Westfalen|North Rhine-Westphalia|Ruhrgebiet|Ruhr area|${[
  "Aachen", "Bielefeld", "Bochum", "Bonn", "Bottrop", "Cologne", "Detmold", "Dortmund", "Duisburg", "Düren", "Düsseldorf",
  "Duesseldorf", "Essen", "Euskirchen", "Gelsenkirchen", "Gütersloh", "Hagen", "Hamm", "Herne", "Hürth", "Iserlohn",
  "Jülich", "Köln", "Krefeld", "Lemgo", "Leverkusen", "Lünen", "Minden", "Moers", "Mönchengladbach", "Mülheim an der Ruhr",
  "Münster", "Neuss", "Oberhausen", "Paderborn", "Ratingen", "Recklinghausen", "Remscheid", "Sankt Augustin", "Siegburg",
  "Siegen", "Solingen", "Troisdorf", "Witten", "Wuppertal",
].join("|")})\\b`);
export const namesNrwPlace = (...texts) => texts.some(t => NRW_PLACES.test(String(t ?? "")));

// Robonn's home area: Bonn and the Rhein-Sieg-Kreis (data/regions.js). Its leads rank first.
const HOME_CITIES = new Set(loadNrw().homeArea.cities);
export const isHomeCity = (city) => HOME_CITIES.has(String(city ?? "").trim());

// The addresses to try for a register entry, best guess first; none for a court not in
// the list above. Most pages answer to court and number alone. Charlottenburg's only
// answer with the company's name as well, so the legal name is the last try.
export function registerPages(register, legalName) {
  const m = parseRegister(register);
  if (!m) return [];
  const court = m[1].replace(" (Berlin)", "").replace(/ \((?!Oder).*\)$/, "");
  const state = COURT_STATE.get(court);
  if (!state) return [];
  const base = `${REGISTER_PAGES}/${state}/${court === "Charlottenburg" ? "Berlin-Charlottenburg" : pathWord(court)}/${m[2]}/`;
  const slug = legalName ? pathWord(legalName.replace(/[.,'’&]/g, "")) : "";
  return [
    ...(COURT_LETTERS[court] ? [`${base}${m[3]}${COURT_LETTERS[court]}`] : []),
    `${base}${m[3]}`,
    ...(slug ? [`${base}${m[3]}/${slug}`] : []),
  ];
}

const isoFromGerman = (m) => `${m[3]}-${m[2]}-${m[1]}`;

// A date the page states as the first entry, or its "Gründungsdatum" field if the first
// shareholder list went into the register folder the same day. The field alone is not
// enough: for Zepta it reads February 2025, while the first entry and the first list are
// November 2024. Measured against 15 field-only pages, the lists agreed 11 times, each time
// with the right date, and exposed Zepta.
export function parseRegisterPage(page) {
  const text = page.replace(/\s+/g, " ");
  const stated = text.match(/Ersteintragung von .{2,160}? ins Handelsregister erfolgte am (\d\d)\.(\d\d)\.(\d{4})/)
    ?? text.match(/Neueintragung vom (\d\d)\.(\d\d)\.(\d{4})/);
  const field = text.match(/Gründungsdatum: ?(\d\d)\.(\d\d)\.(\d{4})/);
  const fieldDate = field && isoFromGerman(field);
  const firstList = [...text.matchAll(/Liste der Gesellschafter - Aufnahme in den Registerordner am (\d\d)\.(\d\d)\.(\d{4})/g)]
    .map(isoFromGerman).sort()[0];
  const registered = stated ? isoFromGerman(stated) : fieldDate && firstList === fieldDate ? fieldDate : null;
  const moved = text.match(/bisher (?:[^,;)]{2,60}, )?Amtsgericht ([^,;)]{2,60}?) (HRB|HRA|GnR) (\d+)(?: ?([A-Z]{1,2})\b)?/);
  return {
    ...(registered ? { registered } : {}),
    ...(!registered && fieldDate ? { seenDate: fieldDate } : {}),
    ...(firstList ? { firstList } : {}),
    ...(moved ? { movedFrom: `Amtsgericht ${normaliseCourt(moved[1])} ${moved[2]} ${moved[3]}${moved[4] ? ` ${moved[4]}` : ""}` } : {}),
    ...(/Umwandlung/.test(text) ? { converted: true } : {}),
  };
}

// The first entry at any court, or no date if it cannot be settled from here: a move whose
// old court cannot be read, or a conversion. `seenDate` is what the page says in those
// cases. Numbers repeat across courts, so a page must show the number that was asked for.
export async function readFirstEntry(register, legalName, hops = 2) {
  const m = parseRegister(register);
  for (const url of registerPages(register, legalName)) {
    let page;
    try {
      page = await get(url);
    } catch {
      await sleep(300);
      continue;
    }
    if (!page.body.includes(`(${m[2]} ${m[3]}`)) continue;
    const nameOnPage = page.body.match(/<title>\s*Handelsregisterauszug von (.+?)(?: aus .+?)? \(/)?.[1];
    const read = parseRegisterPage(pageText(page.body));
    const found = {
      registerPage: page.url,
      ...(nameOnPage ? { nameOnPage: decode(nameOnPage) } : {}),
      ...(read.firstList ? { firstList: read.firstList } : {}),
    };
    if (read.converted) return { ...found, converted: true, seenDate: read.registered ?? read.seenDate };
    if (!read.movedFrom) return read.registered ? { ...found, registered: read.registered } : { ...found, seenDate: read.seenDate };
    if (hops > 0) {
      await sleep(PAUSE_MS);
      const before = await readFirstEntry(read.movedFrom, legalName, hops - 1);
      if (before.registered) return { ...found, registered: before.registered, registerPage: before.registerPage, movedFrom: read.movedFrom };
    }
    return { ...found, movedFrom: read.movedFrom, seenDate: read.registered };
  }
  return {};
}

// What the imprint and the register page add up to: left out with a reason, or proposed,
// with `problem` saying what a person still has to look at. When a page's date is wrong it
// is too late, never too early (a move, a conversion, a stale field), and a shareholder
// list cannot predate the company. So any date before the window rules a company out,
// even one that could not be trusted to rule it in.
export function judge(imprint, first, known, windowStart) {
  if (imprint.foreign) return { why: "the imprint names a company abroad" };
  const outside = outsideNrw(imprint.register);
  if (outside) return { why: `registered outside NRW (Amtsgericht ${outside})` };
  if (imprint.register) {
    const twin = known.registers.get(registerKey(imprint.register));
    if (twin) return { why: `same register entry as ${twin}` };
  }
  const earliest = [first.registered, first.seenDate, first.firstList].filter(Boolean).sort()[0];
  if (earliest && earliest < windowStart) return { why: `the register page shows ${earliest}, before the window`, registerPage: first.registerPage };
  const older = olderThanWindow(imprint.register, known.entries, windowStart);
  if (older) return { why: `register number below ${older.name}'s (registered ${older.registered}), so before the window` };
  if (!imprint.register) return { problem: imprint.problem ?? "no register entry in the imprint" };
  if (first.nameOnPage && imprint.legalName && normName(first.nameOnPage) !== normName(imprint.legalName))
    return { problem: `the register page calls it ${first.nameOnPage}: check it is not an older company`, ...first };
  if (first.registered) return { registered: first.registered, registerPage: first.registerPage, ...(first.movedFrom ? { movedFrom: first.movedFrom } : {}) };
  const problem = first.converted ? `converted from another legal form, so the page's date (${first.seenDate}) settles nothing`
    : first.movedFrom ? `moved from ${first.movedFrom}, and the old court's page has no date`
    : first.seenDate ? `the register page only has a date field (${first.seenDate}), with nothing to confirm it`
    : first.registerPage ? "the register page has no date"
    : "no register page found";
  return { problem, ...(first.registerPage ? { registerPage: first.registerPage } : {}) };
}

// Read a company's imprint, then judge it. The register page costs the mirror up to three
// requests, so it is read only if the imprint and our own data have not settled the matter.
export async function assess(website, known, windowStart, read = { imprint: readImprint, firstEntry: readFirstEntry }) {
  const imprint = website ? await read.imprint(website) : { problem: "the article links no website" };
  const offline = judge(imprint, {}, known, windowStart);
  if (offline.why || !imprint.register) return { ...imprint, ...offline };
  const first = await read.firstEntry(imprint.register, imprint.legalName);
  return { ...imprint, ...judge(imprint, first, known, windowStart) };
}

// ── The dataset ───────────────────────────────────────────────────────────────

// `exceptHost` leaves out one website's own entry, so that a company already on file can be
// checked again without being called its own duplicate.
function loadKnown(exceptHost = null) {
  const review = loadReview();
  const entries = [...loadEntries(), ...review.rejected, ...review.leads]
    .filter(e => !exceptHost || hostOf(e.website) !== exceptHost);
  const seen = loadSeen();
  const names = new Set();
  const hosts = new Set();
  const registers = new Map();
  for (const e of [...entries, ...seen.seen]) {
    if (e.name) names.add(normName(e.name));
    if (e.legalName) names.add(normName(e.legalName));
    const host = e.host ?? hostOf(e.website);
    if (host) hosts.add(host);
    if (e.register) registers.set(registerKey(e.register), e.name);
  }
  return { names, hosts, registers, entries, seen: seen.seen, leads: review.leads.length };
}

// ── Writing ───────────────────────────────────────────────────────────────────

const leadSource = (lead) => `    {\n${Object.entries(lead).map(([k, v]) => `      ${k}: ${JSON.stringify(v)}`).join(",\n")}\n    }`;

// Add to the end of the `leads` array, at the end of the review file. The result is
// loaded again before anything is written: a change in the file's layout must stop the
// run, not corrupt the dataset.
export function addLeads(src, leads) {
  const m = src.match(/(\n  leads: \[)([\s\S]*?)(\s*\]\n\};\s*)$/);
  if (!m) throw new Error(`${REVIEW_FILE}: cannot find the end of the leads array`);
  const body = m[2].trimEnd();
  const added = leads.map(leadSource).join(",\n");
  const next = src.slice(0, m.index) + m[1] + (body ? `${body},\n` : "\n") + added + m[3];
  const count = (s) => evaluate(s, "NEW_STARTUP_REVIEW").leads.length;
  if (count(next) !== count(src) + leads.length) throw new Error(`${REVIEW_FILE}: leads were not added cleanly`);
  return next;
}

export const seenFile = (updated, seen) => {
  const lines = seen.map(e => `    ${JSON.stringify(e)}`).join(",\n");
  return `{\n  "updated": ${JSON.stringify(updated)},\n  "seen": [${lines ? `\n${lines}\n  ` : ""}]\n}\n`;
};

// ── The summary ───────────────────────────────────────────────────────────────

const cell = (s) => String(s ?? "").replace(/\|/g, "\\|");

// North Data has no search address, only a page per company, so it needs the whole entry.
const northData = (p) => {
  const m = String(p.register ?? "").match(/^Amtsgericht (.+)$/);
  if (!m || !p.legalName || !p.city) return "";
  const plus = (t) => encodeURIComponent(t).replace(/%20/g, "+");
  return `https://www.northdata.de/${plus(p.legalName)},+${plus(p.city)}/Amtsgericht+${plus(m[1])}`;
};

export function renderReport({ today, proposals, heldBack, leftOut, read, known }) {
  const links = (p) => [
    p.website && `[site](${p.website})`,
    p.imprint && `[imprint](${p.imprint})`,
    `[article](${p.article})`,
    p.registerPage && `[register page](${p.registerPage})`,
    northData(p) && `[North Data](${northData(p)})`,
  ].filter(Boolean).join(" · ");
  const ready = proposals.filter(p => p.register && p.registered);
  const look = proposals.filter(p => !(p.register && p.registered));
  const out = [];
  out.push(proposals.length
    ? `The finder read the startup press on ${today} and proposes **${proposals.length} ${proposals.length === 1 ? "lead" : "leads"}**. A lead is only a name: nothing joins the list of startups until someone has checked it.`
    : `The finder read the startup press on ${today} and found nothing new.`, "");
  if (ready.length) {
    out.push("### Ready to check", "", "The imprint names a register entry, and its first entry falls inside the window. Left to check: that it is a new, independent technology company, and one independent source.", "");
    out.push("| Startup | Sector guess | City | Legal entity | Register | First entry | Links |", "|---|---|---|---|---|---|---|");
    for (const p of ready) out.push(`| **${cell(p.name)}** | ${p.sector}${p.strong ? "" : " (weak)"} | ${cell(p.city)} | ${cell(p.legalName)} | ${cell(p.register)} | ${p.registered}${p.movedFrom ? " (moved seat)" : ""} | ${links(p)} |`);
    out.push("");
  }
  if (look.length) {
    out.push("### Needs a look", "", "The finder could not settle these. A person can often see in a minute what it could not.", "");
    out.push("| Startup | Sector guess | City | Why | Links |", "|---|---|---|---|---|");
    for (const p of look) out.push(`| **${cell(p.name)}** | ${p.sector}${p.strong ? "" : " (weak)"} | ${cell(p.city)} | ${cell(p.problem)} | ${links(p)} |`);
    out.push("");
  }
  if (heldBack) out.push(`${heldBack} more were held back to keep this review short. They come up again in the next run while they are still in the lookback period.`, "");
  if (proposals.length) {
    out.push("### Reviewing this", "",
      "This pull request is rewritten by the next run, so finish it before then. For each lead in `data/companies/new-startups.review.js`:", "",
      "1. Confirm the first-entry date: the register page linked here, or the [Registerportal](https://www.handelsregister.de) for anything under *Needs a look*.",
      "2. Do the rest of the five-step check in [NEW-STARTUPS.md](../blob/main/NEW-STARTUPS.md).",
      "3. If it passes, add it to `new-startups.js` and remove the lead. If it fails, move it to `rejected` with the reason.",
      "4. Delete a lead that is plainly wrong. It will not be proposed again.", "",
      "A lead you have no time for can stay: merging lists it on the page as named in sources, not checked yet.", "");
  }
  if (leftOut.length) {
    out.push(`<details><summary>Left out by the finder (${leftOut.length})</summary>`, "");
    for (const l of leftOut) out.push(`- [${l.name.replace(/[[\]]/g, "")}](${l.article}): ${l.why}`);
    out.push("", "</details>", "");
  }
  out.push("### Sources read", "");
  for (const r of read) out.push(`- ${r.label}: ${r.error ? `**could not be read (${r.error})**` : `${r.posts} posts, ${r.names} names${r.posts && !r.names ? " — **no names found, so its format may have changed**" : ""}`}`);
  out.push("", `${known} names were already on the map, checked, or proposed before.`);
  return out.join("\n");
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function readSource(source, since) {
  const params = new URLSearchParams({
    ...source.query,
    per_page: "50",
    after: `${since}T00:00:00`,
    _fields: "date,link,title,content",
  });
  const { body } = await get(`${source.api}?${params}`);
  return JSON.parse(body);
}

// One line per site: everything the five-step check needs from the imprint and the register.
export function renderCheck(website, v) {
  const verdict = v.why ? `left out: ${v.why}`
    : v.registered ? `in the window, first entry ${v.registered}${v.movedFrom ? ` (moved from ${v.movedFrom})` : ""}`
    : `needs a look: ${v.problem}`;
  return [`${hostOf(website)}: ${verdict}`, v.onFile && `already on file as ${v.onFile}`, v.legalName, v.city, v.register, v.imprint, v.registerPage].filter(Boolean).join(" | ");
}

async function checkSites(sites, windowStart) {
  const urls = sites.map(s => (/^https?:\/\//.test(s) ? s : `https://${s}`));
  if (!urls.length || urls.some(u => !hostOf(u).includes("."))) {
    console.error("✗ --check needs websites, e.g. --check https://fuzzware.io");
    process.exit(2);
  }
  const { entries } = loadKnown();
  for (const [i, url] of urls.entries()) {
    if (i) await sleep(PAUSE_MS);
    const onFile = entries.find(e => hostOf(e.website) === hostOf(url))?.name;
    console.log(renderCheck(url, { ...await assess(url, loadKnown(hostOf(url)), windowStart), onFile }));
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes("--check")) return checkSites(argv.filter(a => !a.startsWith("--")), windowStartOn());
  const flag = (name) => { const i = argv.indexOf(name); return i === -1 ? null : argv[i + 1]; };
  const write = argv.includes("--write");
  const reportFile = flag("--report");
  const sinceArg = flag("--since");
  if (sinceArg !== null && !/^\d{4}-\d{2}-\d{2}$/.test(sinceArg)) {
    console.error("✗ --since needs a date, e.g. --since 2026-09-01");
    process.exit(2);
  }

  const now = new Date();
  const today = isoDay(now);
  const since = sinceArg ?? isoDay(new Date(now.getTime() - LOOKBACK_DAYS * 864e5));
  const windowStart = windowStartOn(now);
  const known = loadKnown();

  // 1. Read the sources. One that fails is reported and the rest carry on.
  const read = [];
  const found = new Map();
  for (const source of SOURCES) {
    try {
      const posts = await readSource(source, since);
      let names = 0;
      for (const post of posts) {
        for (const c of source.read(post)) {
          names++;
          const key = normName(c.name);
          if (!found.has(key)) found.set(key, { ...c, article: post.link, published: post.date.slice(0, 10), source: source.label, nrw: !!source.nrw });
        }
      }
      read.push({ label: source.label, posts: posts.length, names });
    } catch (e) {
      read.push({ label: source.label, error: e.message });
    }
    process.stderr.write(`${read.at(-1).label}: ${read.at(-1).error ?? `${read.at(-1).posts} posts, ${read.at(-1).names} names`}\n`);
  }

  // 2. Keep what the article alone cannot rule out.
  let alreadyKnown = 0;
  const leftOut = [];
  const candidates = [];
  for (const c of found.values()) {
    const scope = classify(c.text);
    const year = statedFounding(c.text);
    if (known.names.has(normName(c.name)) || known.hosts.has(hostOf(c.website))) alreadyKnown++;
    else if (NOT_A_STARTUP.test(c.name)) leftOut.push({ ...c, why: "an investor, event or similar, not a startup" });
    else if (soundsForeign(c.text)) leftOut.push({ ...c, why: "based abroad, according to the article" });
    else if (year && year < +windowStart.slice(0, 4)) leftOut.push({ ...c, why: `the article says founded in ${year}, before the window` });
    else if (!scope.sector) leftOut.push({ ...c, why: scope.why });
    else candidates.push({ ...c, ...scope });
  }

  // 3. Read each one's imprint and register page. Mission-first, so a slow site costs the weak names.
  const assessed = [];
  const remembered = [];
  candidates.sort((a, b) => b.strong - a.strong);
  for (const c of candidates) {
    const verdict = await assess(c.website, known, windowStart);
    process.stderr.write(`  ${c.name}: ${verdict.why ?? verdict.registered ?? verdict.problem}\n`);
    if (!verdict.why && !verdict.register && !c.nrw && !namesNrwPlace(verdict.city, c.text))
      verdict.why = "no register court, and neither the imprint nor the article names a place in NRW";
    if (verdict.why) {
      leftOut.push({ ...c, why: verdict.why });
      remembered.push({ name: c.name, host: hostOf(c.website), found: today, outcome: verdict.why, source: c.article });
    } else {
      assessed.push({ ...c, ...verdict, city: verdict.city || (c.nrw ? "" : cityFromText(c.text)) });
    }
    if (c.website) await sleep(PAUSE_MS);
  }

  // 4. Best first: Bonn/Rhein-Sieg, then mission over weak, a settled date over none, a
  //    register over none, newest first.
  assessed.sort((a, b) => isHomeCity(b.city) - isHomeCity(a.city) || b.strong - a.strong || !!b.registered - !!a.registered || !!b.register - !!a.register || b.published.localeCompare(a.published));
  const proposals = assessed.slice(0, MAX_PROPOSALS);
  const heldBack = assessed.length - proposals.length;

  const report = renderReport({ today, proposals, heldBack, leftOut, read, known: alreadyKnown });
  console.log(report);
  if (reportFile) writeFileSync(resolve(ROOT, reportFile), `${report}\n`);

  if (write && proposals.length) {
    const leads = proposals.map(p => ({
      name: p.name,
      ...(p.city ? { city: p.city } : {}),
      state: SCOPE_STATE,
      note: `sector guess: ${p.sector}; from ${p.source}${p.problem ? `; ${p.problem}` : ""}`,
      ...(p.website ? { website: p.website } : {}),
      source: p.article,
      found: today,
      ...(p.legalName ? { legalName: p.legalName } : {}),
      ...(p.register ? { register: p.register } : {}),
      ...(p.registered ? { registered: p.registered } : {}),
      ...(p.registerPage ? { registerPage: p.registerPage } : {}),
      ...(p.imprint ? { imprint: p.imprint } : {}),
    }));
    const reviewPath = join(ROOT, REVIEW_FILE);
    writeFileSync(reviewPath, addLeads(readFileSync(reviewPath, "utf8"), leads));
    const seen = [
      ...known.seen,
      ...proposals.map(p => ({ name: p.name, host: hostOf(p.website), found: today, outcome: "proposed", source: p.article })),
      ...remembered,
    ];
    writeFileSync(join(ROOT, SEEN_FILE), seenFile(today, seen));
    process.stderr.write(`Added ${leads.length} leads to ${REVIEW_FILE}.\n`);
  }

  // A run that read nothing would otherwise pass in silence, with no pull request either.
  if (read.every(r => r.error)) {
    console.error("✗ no source could be read");
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
