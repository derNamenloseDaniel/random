/* The questions of the "Quiz of the day" (learn/daily.js, QUIZ.md "Quiz of the day"). Days in advance, so a new version never changes a day that runs.
     node daily.js [days]    fills up to <days> (90) from today on. tools/release/build.sh does this before every push, after translate.js: the German texts come from de/learn/names/
     node daily.js again     makes every day from tomorrow on anew, after a change of the rules. Not shortly before midnight in Berlin
     node daily.js check     writes nothing, exit 1 if days are missing or a question points at something that is gone (tests/data_check.js does this too)
   tools/daily.txt           which questions a day has, one line per day for good: "2026-12-27 bollards/easy/au codes/end/de ...". It also says what was asked already
   learn/daily/<day>.js      the same with everything the page needs, in both languages. Of the past only the last two weeks
   learn/data/world-daily.js the map: the countries of the clue quizzes without their clues
   Today and tomorrow are never touched again (a push at 23:59 is online after midnight). Later days get new texts and pictures when those change, and another question where one is gone.
   learn/data/world-daily-has.js  what every country has of each kind, shown after a miss (near() in daily-page.js)
   learn/daily-maps/               the maps of single countries, see daily-places.js
   Rules: only countries with Street View and only quizzes that help in GeoGuessr, 10 a day, half of them inside a country, no question twice while others that may come are left, the same country in the same kind and the same picture at least 14 days apart, never two of a kind in a row, easy ones first */
"use strict";
const places = require("./daily-places.js"), fs = require("fs"), path = require("path"), vm = require("vm"), G = path.join(__dirname, "../.."), PLAN = path.join(__dirname, "daily.txt"), OUT = path.join(G, "learn/daily"), MAP = path.join(G, "learn/data/world-daily.js"), OWN = path.join(G, "learn/data/world-daily-has.js");
const N = 10, AHEAD = 90, APART = 14, PAST = 14, FIRST = "2026-12-27", read = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const num = d => Date.parse(d + "T00:00Z") / 864e5, name = n => new Date(n * 864e5).toISOString().slice(0, 10), today = () => num(new Intl.DateTimeFormat("sv", { timeZone: "Europe/Berlin" }).format(new Date())); // days are counted from 1970, as in learn/daily.js
/* world: kind: file, the layers that are asked with how hard they are (1 to 4). Only what tools/plan/use.json gives a 2 or 3: so no dialing codes (the plus is hardly ever on a sign), no hard bollards and poles, no rare lines. The color of the middle line is left out, it is one of two answers for half of the world */
const KINDS = { bollards: { easy: 1, middle: 2 }, poles: { easy: 1, middle: 2 }, chevrons: { easy: 2 }, plates: { plate: 2, both: 3 }, writing: { script: 1, street: 2, letter: 3 }, codes: { end: 2 }, pairs: { europe: 1.5, asia: 1.5, america: 1.5 } };
const HAS = { ...KINDS, bollards: { ...KINDS.bollards, hard: 3 }, poles: { ...KINDS.poles, hard: 3 }, lines: { special: 2 }, chevrons: { ...KINDS.chevrons, pairs: 2.5 }, codes: { end: 2, call: 2.5 } }; // days from before still ask for these
/* the mix of a day: half of it inside countries (daily-places.js), one of a view, two of a kind, one inside a country. What use.json gives a 3 comes this much more often than a 2 */
const INSIDE = 5, SAME = 2, OFTEN = 1.6, MIX = num("2026-12-28"); // MIX: the first day like this. The day before had the world only

function data(kind, lang) { // window.LEARN_DATA of a clue quiz, or only what is different in German
  const w = {}; w.window = w; if (!lang) { vm.runInContext(read(path.join(G, `learn/data/world-${kind}.js`)), vm.createContext(w)); return w.LEARN_DATA; }
  let o = {}; w["_" + lang] = { names: v => { if (v) o = v; } }; vm.runInContext(read(path.join(G, lang, `learn/names/world-${kind}.js`)), vm.createContext(w)); return o.LEARN_DATA || {};
}
let known = null; function pool() { // {id: question} of everything that is clear enough for a quiz without choices
  if (known) return known; known = {}; for (const v of Object.values(places.all())) Object.assign(known, v.questions); const land = Object.values(data("bollards").layers)[0].items; // the same countries in every file
  for (const k in KINDS) { const D = data(k), DE = data(k, "de"); for (const l in KINDS[k]) for (const [q, v] of Object.entries(D.layers[l].items)) {
    if (!v.on || v.skip || !v.img || (v.also || []).length > 4 /* seen in half of the world: a guess */ || [...v.on, ...(v.vs || [])].some(c => !land[c]?.d || land[c].sv !== 2 /* no Street View: never in the game */)) continue;
    const de = DE.layers?.[l]?.items?.[q] || {}, t = {}; for (const x of ["n", "hint", "but"]) if (de[x] && de[x] !== v[x]) t[x] = de[x];
    let lv = KINDS[k][l]; if (k === "codes") { if (land[v.on[0]].n.toLowerCase().replace(/[^a-z]/g, "").startsWith(q)) lv = 1; } // .fr, .it
    known[`${k}/${l}/${q}`] = { id: `${k}/${l}/${q}`, view: `world-${k}/${l}`, k, lv, n: v.n, on: v.on, ...(v.also ? { also: v.also } : {}), ...(v.vs ? { vs: v.vs } : {}), img: v.img, hint: v.hint || "", ...(v.but ? { but: v.but } : {}), ...(Object.keys(t).length ? { de: t } : {}) };
  } }
  return known;
}
const plan = () => fs.existsSync(PLAN) ? read(PLAN).split("\n").filter(l => /^\d/.test(l)).map(l => { const [d, ...q] = l.split(" "); return { n: num(d), q }; }) : [];
const text = (n, q) => `/* made by learn/tools/daily.js, do not edit */\n(window.LEARN_DAILY ||= {})[${n}] = ${JSON.stringify({ q }).replace(/\{"id"/g, "\n{\"id\"")};\n`;
const from = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const world = q => /^world-/.test(q.view), ends = q => q.on.length > 3 || !world(q) ? [] : q.on, traits = q => world(q) ? [...ends(q).map(c => c + "|" + q.k), q.img] : [q.id], landOf = q => world(q) ? "" : places.all()[q.view].land; // traits: what must not come again soon

function pickDay(n, days, keep = []) { // the questions of day n. days: all other days, keep: questions of this day that stay
  const P = pool(), all = Object.values(P), U = places.use(), r = from(n * 7919), uses = {}, near = new Set(), count = {}, late = new Set(), views = {};
  for (const q of all) (views[q.view] ||= []).push(q); for (const v in views) if (!(U[v]?.use > 1)) throw Error(`${v}: not useful enough for the quiz of the day (tools/plan/use.json)`);
  for (const d of days) for (const id of d.q) { uses[id] = (uses[id] || 0) + 1; const q = P[id]; if (!q) continue; if (d.n >= MIX) count[q.view] = (count[q.view] || 0) + 1; if (Math.abs(d.n - n) < APART) traits(q).forEach(t => near.add(t)); if (Math.abs(d.n - n) < 2 && !world(q)) late.add(q.view); }
  /* the view that is furthest behind its share comes next, first inside a country, then on the world, and so on */
  const got = keep.map(id => P[id]), share = v => (count[v] || 0) / (U[v].use > 2 ? OFTEN : 1), dry = new Set(), of = f => got.filter(f).length; let more = 0;
  while (got.length < N) {
    const inside = of(q => !world(q)) < INSIDE && (of(world) >= N - INSIDE || got.length % 2 === 0), can = Object.keys(views).filter(v => { const q = views[v][0]; return !dry.has(v) && world(q) === !inside && !late.has(v) && !got.some(p => p.view === v || !world(p) && landOf(p) === landOf(q)) && of(p => p.k === q.k) < SAME; }).map(v => [share(v) + r() * .9, v]).sort((a, b) => a[0] - b[0]);
    if (!can.length) { if (more++ > 9) throw Error(`${name(n)}: no question fits`); dry.clear(); continue; } // whatever is left was asked too recently: one that was asked before
    const v = can[0][1], own = views[v], least = Math.min(...own.map(q => uses[q.id] || 0)), here = new Set(got.flatMap(ends)), fit = own.filter(q => (uses[q.id] || 0) <= least + more && !traits(q).some(t => near.has(t)) && !ends(q).some(c => here.has(c)) && !got.some(p => p.img && p.img === q.img)); if (!fit.length) { dry.add(v); continue; }
    got.push(fit[r() * fit.length | 0]);
  }
  /* easy ones first, with a little chance in it. No two of a kind in a row: a kind that has half of what is left has to be next */
  const left = got.map(q => [q.lv + r() * .8, q]).sort((a, b) => a[0] - b[0]).map(x => x[1]), out = []; while (left.length) {
    const last = out.at(-1)?.k, big = [...new Set(left.map(q => q.k))].find(k => left.filter(q => q.k === k).length * 2 > left.length), i = big && big !== last ? left.findIndex(q => q.k === big) : left.findIndex(q => q.k !== last); out.push(left.splice(Math.max(0, i), 1)[0]);
  }
  return out.map(q => q.id);
}
function mapFile() { // the countries alone: outlines, names, parts of the world
  const D = data("bollards"), items = Object.fromEntries(Object.entries(Object.values(D.layers)[0].items).filter(([, v]) => !v.on)); return `/* made by learn/tools/daily.js from learn/data/world-bollards.js, do not edit */\nwindow.LEARN_DATA = ${JSON.stringify({ fit: D.fit, layers: { day: { items } }, base: D.base })};\n`;
}
const WHOLE = { chevrons: "all", lines: "mid" }, PLAIN = { white: [["White center line", "Weiße Mittellinie"]], yellow: [["Yellow center line", "Gelbe Mittellinie"]], both: [["White or yellow center line", "Weiße oder gelbe Mittellinie"]] }; // the layer with a picture for every country, and what its pictures are called if no clue has the same one. The same names: PLAIN in quiz.js
function hasFile() {
  const words = new Map(), no = w => words.get(w) ?? (words.set(w, words.size), words.size - 1), out = {}, bare = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  for (const k in HAS) { const D = data(k), DE = data(k, "de"), de = (l, q, v) => { const n = DE.layers?.[l]?.items?.[q]?.n; return n && n !== v.n ? [n] : []; }; out[k] = Object.keys(HAS[k]).flatMap(l => Object.entries(D.layers[l].items).filter(([, v]) => v.on && v.img && !v.skip && !v.two).map(([q, v]) => [l, v.img, v.on, (bare(v.n).match(/\p{L}{4,}/gu) || []).filter(w => w !== "with").map(no), v.vs || 0, v.n, ...de(l, q, v)]));
    const all = WHOLE[k] && D.layers[WHOLE[k]].items; if (!all) continue; const like = u => k === "chevrons" ? u.replace(/[ik\d]+(?=\.svg)/, "") : u, named = Object.entries(D.layers).flatMap(([l, L]) => Object.entries(L.items).filter(([, v]) => v.on && v.img).map(([q, v]) => [v.img, [v.n, ...de(l, q, v)]]));
    (out.own ||= {})[k] = Object.fromEntries(Object.entries(all).filter(([, v]) => !v.on && v.img).map(([c, v]) => [c, [v.img, ...(PLAIN[v.img.split("/").pop().slice(0, -4)] || named.find(x => x[0] === v.img) || named.find(x => like(x[0]) === like(v.img)) || [0, [""]]).slice(-1)[0]]])); // every country of the map, also those with nothing special
  }
  out.usual = { plates: data("plates").usual }; // what those have that have nothing special
  return `/* made by learn/tools/daily.js, do not edit: what every country has, see near() in daily-page.js */\nwindow.LEARN_HAS = ${JSON.stringify(out)};\n`;
}
const file = n => path.join(OUT, name(n) + ".js"), full = d => text(d.n, d.q.map(id => ({ ...pool()[id], lv: undefined })));
function fill(ahead = AHEAD, again = false) {
  const t = today(), P = pool(), days = plan().filter(d => !again || d.n <= t); places.write(); if (!fs.existsSync(OWN) || read(OWN) !== hasFile()) fs.writeFileSync(OWN, hasFile()); fs.mkdirSync(OUT, { recursive: true }); if (!fs.existsSync(MAP) || read(MAP) !== mapFile()) fs.writeFileSync(MAP, mapFile());
  let made = 0, fixed = 0; for (const d of days) if (d.n > t + 1 && d.q.some(id => !P[id])) { d.q = pickDay(d.n, days.filter(x => x !== d), d.q.filter(id => P[id])); fixed++; }
  for (let n = days.length ? days.at(-1).n + 1 : num(FIRST); n < t + ahead; n++) { days.push({ n, q: pickDay(n, days) }); made++; }
  fs.writeFileSync(PLAN, `# made by learn/tools/daily.js, do not edit: which questions each "Quiz of the day" has\n${days.map(d => [name(d.n), ...d.q].join(" ")).join("\n")}\n`);
  for (const d of days) if (d.n >= t - PAST && (d.n > t + (again ? 0 : 1) || !fs.existsSync(file(d.n)))) { const s = full(d); if (!fs.existsSync(file(d.n)) || read(file(d.n)) !== s) fs.writeFileSync(file(d.n), s); }
  const on = new Set(days.filter(d => d.n >= t - PAST).map(d => name(d.n) + ".js")); for (const f of fs.readdirSync(OUT)) if (!on.has(f)) fs.unlinkSync(path.join(OUT, f));
  console.log(`quiz of the day: ${days.at(-1).n - t} more days, ${made} new, ${fixed} changed`);
}
function rules(q) { // what a mixed day has to keep to
  const bad = [], U = places.use(), most = (what, f, max) => { const c = {}; for (const x of q) { const v = f(x); if (v) c[v] = (c[v] || 0) + 1; } for (const v in c) if (c[v] > max) bad.push(`${c[v]} questions of ${what} ${v}`); }, inside = q.filter(x => !world(x)).length;
  most("the view", x => x.view, 1); most("the kind", x => x.k, SAME); most("the country", landOf, 1); if (inside !== INSIDE) bad.push(`${inside} questions inside a country`); for (const x of q) if (!(U[x.view]?.use > 1)) bad.push(`${x.id} is not useful enough`); return bad;
}
function check(t = today(), least = 30) { // a list of what is wrong
  const bad = [], P = pool(), days = plan(), more = (days.at(-1)?.n ?? t) - t; if (more < least) bad.push(`only ${more} days left, at least ${least} are needed: run node geoguessr/learn/tools/daily.js`);
  if (!fs.existsSync(MAP) || read(MAP) !== mapFile()) bad.push("learn/data/world-daily.js is out of date"); if (!fs.existsSync(OWN) || read(OWN) !== hasFile()) bad.push("learn/data/world-daily-has.js is out of date"); bad.push(...places.check());
  days.forEach((d, i) => { const at = name(d.n); if (i && d.n !== days[i - 1].n + 1) bad.push(`${at}: a day is missing before it`); if (d.n < t) return; if (d.q.length !== N || new Set(d.q).size !== N) bad.push(`${at}: not ${N} questions`);
    if (!fs.existsSync(file(d.n))) return bad.push(`${at}: no file in learn/daily/`); const w = {}; w.window = w; vm.runInContext(read(file(d.n)), vm.createContext(w)); const q = w.LEARN_DAILY?.[d.n]?.q || []; if (q.map(x => x.id).join() !== d.q.join()) bad.push(`${at}: the file has other questions than daily.txt`);
    for (const id of d.q) if (!P[id] && d.n > t + 1) bad.push(`${at}: ${id} does not exist any more`); for (const x of q) if (x.img && !fs.existsSync(path.join(G, "learn", x.img))) bad.push(`${at}: the picture of ${x.id} is gone: ${x.img}`);
    if (d.n > t + 1 && d.q.every(id => P[id]) && read(file(d.n)) !== full(d)) bad.push(`${at}: out of date, run node geoguessr/learn/tools/daily.js`);
    q.forEach((x, j) => { if (j && q[j - 1].k === x.k) bad.push(`${at}: two of a kind in a row`); if (!x.view !== d.n < MIX) bad.push(`${at}: ${x.id} does not say where it comes from`); });
    if (d.n >= MIX && d.q.every(id => P[id])) bad.push(...rules(d.q.map(id => P[id])).map(x => `${at}: ${x}`)); });
  for (const [i, a] of days.entries()) for (const b of days.slice(i + 1, i + APART)) { const s = new Set(a.q.filter(id => P[id]).flatMap(id => traits(P[id]))); for (const id of b.q) if (P[id] && traits(P[id]).some(x => s.has(x))) bad.push(`${name(b.n)}: ${id} is too close to ${name(a.n)}`); }
  return bad;
}
module.exports = { MIX, rules, check, plan, pool, num, name, today, N, APART };
if (require.main === module) { if (process.argv[2] === "check") { const bad = check(); console.log(bad.join("\n") || "quiz of the day: fine"); process.exitCode = bad.length ? 1 : 0; } else fill(+process.argv[2] || AHEAD, process.argv[2] === "again"); }
