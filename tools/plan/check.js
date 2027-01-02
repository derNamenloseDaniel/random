// Checks the research in this folder: node tools/plan/check.js [another countries.json, may be only some countries]
// Fails if a country with official Street View is missing, a map does not exist, a clue has no source or a score is out of range.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..", ".."), bad = [], no = (w, t) => bad.push(`${w}: ${t}`);
const page = f => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(root, "geoguessr", "learn", f), "utf8"), w); return w; }, json = f => JSON.parse(fs.readFileSync(f, "utf8"));
const maps = page("catalog.js").LEARN_CATALOG.maps, land = page("data/world.js").LEARN_DATA.layers.country.items, views = new Set(maps.flatMap(m => m.modes.map(o => `${m.key}/${o.id}`))), need = Object.keys(land).filter(k => land[k].sv === 2);
const KINDS = "side phone roads regions cities plates poles bollards signs chevrons lines language script street car follow camera landscape buildings domain other".split(" "), NARROWS = ["group", "country", "region", "city"], SURE = ["two", "one", "unsure"], READ = ["page", "search", "repo"], EFFORT = ["small", "medium", "large"];
const text = (v, max = 400) => typeof v === "string" && v.trim().length > 1 && v.length <= max, host = u => { try { return new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join("."); } catch { return ""; } };
const some = process.argv[2], all = json(some || path.join(__dirname, "countries.json")), count = { two: 0, one: 0, unsure: 0 }; let clues = 0;
if (!some) for (const k of need) if (!all[k]) no(k, `${land[k].n} is missing`);
for (const [k, c] of Object.entries(all)) {
  if (!need.includes(k)) { no(k, "is not a country with official Street View"); continue; } if (c.name !== land[k].n) no(k, `name is ${land[k].n}`); if (c.continent !== land[k].g) no(k, `continent is ${land[k].g}`); if (!text(c.short)) no(k, "no short summary");
  if (!Array.isArray(c.clues) || !c.clues.length) { no(k, "no clues"); continue; } const ids = new Set();
  for (const x of c.clues) {
    const w = `${k}/${x.id}`; clues++; if (!/^[a-z0-9-]{2,40}$/.test(x.id) || ids.has(x.id)) no(w, "id missing, wrong or twice"); ids.add(x.id); if (!KINDS.includes(x.kind)) no(w, `kind ${x.kind}`); if (!text(x.title, 80)) no(w, "no title"); if (!text(x.tells)) no(w, "tells is missing or too long"); if (!NARROWS.includes(x.narrows)) no(w, `narrows ${x.narrows}`);
    for (const s of ["often", "narrow", "learn"]) { const v = x.scores?.[s]; if (!Array.isArray(v) || !Number.isInteger(v[0]) || v[0] < 1 || v[0] > 5) no(w, `score ${s} is not 1 to 5`); else if (!text(v[1], 220)) no(w, `score ${s} has no reason`); }
    if (!Array.isArray(x.have)) no(w, "have is not a list"); else for (const h of x.have) if (!views.has(h)) no(w, `no such view: ${h}`);
    if (x.quiz) { if (!text(x.quiz.ask, 220)) no(w, "quiz without a question"); if (!Number.isInteger(x.quiz.items) || x.quiz.items < 2) no(w, "quiz without a number of items"); if (!EFFORT.includes(x.quiz.effort)) no(w, `effort ${x.quiz.effort}`); if (!x.have.length && !x.data?.length) no(w, "a new quiz without data"); } else if (!text(x.noquiz, 220)) no(w, "neither a quiz nor a reason against it");
    for (const d of x.data || []) if (!text(d.name, 120) || !/^https:\/\//.test(d.url) || !text(d.license, 80)) no(w, "data needs name, url and license");
    if (!Array.isArray(x.src) || !x.src.length) no(w, "no source"); else for (const s of x.src) { if (!/^https?:\/\/\S+$/.test(s.u)) no(w, `source without an address: ${s.u}`); if (!READ.includes(s.read)) no(w, `source: how was it read? ${s.read}`); }
    if (!SURE.includes(x.sure)) no(w, `sure ${x.sure}`); else { count[x.sure]++; const h = new Set((x.src || []).map(s => host(s.u))); if (x.sure === "two" && h.size < 2) no(w, "sure: two, but the sources are one site"); if (x.sure !== "unsure" && !(x.src || []).some(s => s.read !== "search") && h.size < 2) no(w, "only seen in one search result: unsure"); }
  }
  if (c.best) { const x = c.clues.find(x => x.id === c.best); if (!x) no(k, `best: no clue ${c.best}`); else if (!x.quiz) no(k, `best: ${c.best} is no quiz`); } else if (!text(c.none)) no(k, "neither a best quiz nor a reason why there is none");
}
if (!some) {
  const use = json(path.join(__dirname, "use.json")); for (const v of views) if (!use.views[v]) no("use.json", `${v} is missing`); for (const [v, u] of Object.entries(use.views)) { if (!views.has(v)) no("use.json", `no such view: ${v}`); if (![1, 2, 3].includes(u.use)) no("use.json", `${v}: ${u.use} is not 1 to 3`); if (!text(u.why, 160)) no("use.json", `${v}: no reason`); }
  if (!Array.isArray(use.start) || use.start.length < 8 || use.start.length > 12) no("use.json", "about ten steps to start"); else { if (use.start[0].view !== "world/side") no("use.json", "it starts with the driving side"); for (const s of use.start) { if (!views.has(s.view)) no("use.json", `start: no such view: ${s.view}`); if (!text(s.why, 200)) no("use.json", `start: ${s.view} has no reason`); } }
  // checked.json: what a second look at every entry of the world maps gave. two: a second site says the same, one: only this site was opened, open: [why it is unsure, where to look]
  const seen = json(path.join(__dirname, "checked.json")), now = new Set(), tally = {}; for (const m of ["poles", "bollards", "chevrons", "lines", "plates", "writing"]) for (const [l, { items }] of Object.entries(page(`data/world-${m}.js`).LEARN_DATA.layers)) for (const [i, x] of Object.entries(items)) if (x.on) now.add(`${m}/${l}/${i}`);
  for (const k of now) if (!seen[k]) no("checked.json", `${k} is missing: open a second source for it`);
  for (const [k, v] of Object.entries(seen)) { if (!now.has(k)) no("checked.json", `no such entry: ${k}`); if (!["two", "one", "open"].includes(v[0]) || v.length !== (v[0] === "open" ? 3 : 2) || !/^https:\/\/\S+$/.test(v.at(-1)) || v[0] === "open" && !text(v[1])) no("checked.json", `${k}: state, reason or address`); tally[v[0]] = (tally[v[0]] || 0) + 1; }
  console.log(`world maps: ${now.size} entries, ${tally.two} with two sites, ${tally.one} with one, ${tally.open} unsure`);
  if (!fs.existsSync(path.join(__dirname, "PLAN.md"))) no("PLAN.md", "is missing");
}
for (const b of bad) console.log("FAIL " + b); console.log(`${Object.keys(all).length} of ${need.length} countries, ${clues} clues: ${count.two} with two sources, ${count.one} with one, ${count.unsure} unsure`); console.log(bad.length ? `${bad.length} FAILED` : "ALL PASSED"); process.exit(bad.length ? 1 : 0);
