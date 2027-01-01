// Checks pages and data of the click quiz without a browser. node data_check.js [key ...]     no key = every map in catalog.js that uses quiz.js
const fs = require("fs"), path = require("path"), vm = require("vm"), G = path.join(__dirname, "..", "geoguessr"), L = path.join(G, "learn");
let bad = 0; const fail = (k, m) => { bad++; console.log(`FAIL ${k}: ${m}`); }, read = f => fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
const pages = fs.readdirSync(G).filter(f => /^learnable-.*\.html$/.test(f)).map(f => ({ f, t: read(path.join(G, f)) })).filter(p => /learn\/quiz\.js/.test(p.t) && !/learn\/daily-page\.js/.test(p.t)); // the quiz of the day has no map of its own: its questions are checked below
for (const m of require("../geoguessr/learn/tools/daily.js").check()) fail("quiz of the day", m); // enough days ahead, every question and picture still there
const want = process.argv.slice(2), seen = [], cfgs = {};
for (const { f, t } of pages) {
  const box = { window: {} }; box.window.window = box.window; vm.createContext(box);
  const run = (code, what) => { try { vm.runInContext(code, box); return true; } catch (e) { fail(f, what + ": " + e.message); return false; } };
  const cfg = [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n"); for (const m of t.matchAll(/src="learn\/data\/([a-z-]+)\.js/g)) if (!m[1].endsWith("-photos")) { run(read(path.join(L, "data", m[1] + ".js")) || "", "data"); vm.runInContext("var LEARN_DATA = window.LEARN_DATA", box); } /* a page may build its settings from the data */ if (!run(cfg, "settings")) continue;
  const C = box.window.LEARN, k = C.key; if (want.length && !want.includes(k)) continue; seen.push(k); cfgs[k] = { C, f };
  const dt = read(path.join(L, "data", k + ".js")), it = read(path.join(L, "index", k + ".js")); if (!dt || !it) { fail(k, "data or index file is missing"); continue; }
  if (!box.window.LEARN_DATA && !run(dt, "data") || !run(it, "index")) continue; /* not twice: a page may add to the data */ const D = box.window.LEARN_DATA, I = (box.window.LEARN_INDEX || {})[k]; if (!I) { fail(k, "index has another key"); continue; }
  for (const w of ["key", "id", "country", "views", "placeholder", "search", "layers", "about"]) if (!C[w]) fail(k, "setting missing: " + w);
  if (!t.includes(`learn/data/${k}.js`)) fail(k, "page loads other data"); if (!t.includes(`<title>${C.views?.[C.layers[0].id]?.title}</title>`)) fail(k, "title of the first view differs from <title>, run tools/previews.js");
  const kb = dt.length / 1024, [x0, y0, x1, y1] = D.fit; let n = 0; if (kb > (Object.values(D.layers).some(l => Object.keys(l.items).length > 300) ? 700 : C.layers[0].dots ? 560 : 450)) fail(k, `data is ${kb | 0} KB`); if (it.length > 60000) fail(k, `index is ${it.length / 1024 | 0} KB`);
  if (!(x1 > x0 && y1 > y0) || Math.max(x1 - x0, y1 - y0) < 150 || Math.max(x1 - x0, y1 - y0) > (/^world/.test(k) ? 2600 : 2000)) fail(k, "size of the map: " + D.fit);
  if (D.base?.land && D.base.names?.length > 1 && !D.base.borders && !/^(usa|puerto-rico)/.test(k)) fail(k, "no borders between the neighbors, run tools/borders.py");
  const dir = path.join(L, "img", k, "photo"), files = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []), pt = read(path.join(L, "data", k + "-photos.js")); // real photos: file, author, free license, link to the source
  if (!!pt !== t.includes(`learn/data/${k}-photos.js`)) fail(k, "photos: page and data do not fit together");
  if (pt && run(pt, "photos")) for (const [l, o] of Object.entries(box.window.LEARN_PHOTOS)) for (const [q, a] of Object.entries(o)) {
    if (!D.layers[l]?.items[q] || D.layers[l].items[q].skip) fail(k, `photo of an unknown item: ${l}/${q}`); if (!a.length) fail(k, `no photo in ${l}/${q}`);
    for (const p of a) { const size = {}; for (const u of [p.f, p.q]) if (u) { const f = path.join(L, u), b = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(12); size[u] = b.length; files.delete(path.basename(u)); if (b.length > 130000 || b.readUInt16BE(0) !== 0xffd8 && b.toString("latin1", 8, 12) !== "WEBP") fail(k, `photo ${u}: missing, no JPG or WebP or too big`); }
      if (p.q) { // two versions: f with the name of the area on it, q without, for all that asks. The files tell which is which: "-name", and blurred is smaller
        if (a.length !== 1) fail(k, `${l}/${q}: a photo in two versions stands alone`); if (D.layers[l].items[q]?.img !== p.q) fail(k, `${l}/${q}: the picture for the map and the quiz is not the retouched one`);
        if (!/-name\.\w+$/.test(p.f) || /-name\./.test(p.q) || !(size[p.q] < size[p.f] * .8)) fail(k, `${l}/${q}: original and retouched picture are mixed up`); }
      if (!p.by || !/^(CC BY(-SA)? \d|CC0|Public domain)/.test(p.lic) || !/^https?:\/\//.test(p.lu) || !/^https:\/\//.test(p.url)) fail(k, `photo ${p.f}: author, license or link`); }
  }
  if (files.size) fail(k, "photos that nothing shows: " + [...files].join(" "));
  if (/photo\/[\w-]*-name\./.test(dt)) fail(k, "a picture with the name of the area on it is in the data, map and quiz would show it");
  for (const l of C.layers) {
    const S = D.layers[l.id]; if (!S) { fail(k, "no data for layer " + l.id); continue; } const ks = Object.keys(S.items), names = new Set(); n += ks.length;
    if (!/^(name|image|number|shield)$/.test(l.ask)) fail(k, "ask: " + l.ask); if (!/^(abbr|name|key|image|shield)$/.test(l.show)) fail(k, "show: " + l.show); if (l.unit?.length !== 2) fail(k, "unit");
    if ((l.quiet ? (I.items.country || Object.values(I.items)[0]).length - (I.skip?.[l.id]?.length || 0) : I.items[l.id]?.length) !== ks.filter(q => !S.items[q].skip && !(C.sv && l.scope && S.items[q].sv !== 2)).length) fail(k, "index has another number of items: " + l.id);
    for (const q of ks) {
      const v = S.items[q], w = `${l.id}/${q}`; if (!/^[A-Za-z0-9]+$/.test(q)) fail(k, w + " key"); if (!v.n) fail(k, w + " has no name");
      const own = (l.ask === "name" ? v.n : q) + (C.lands ? " in " + v.g : "") /* one country at a time */; if (names.has(own)) fail(k, w + " asks for the same as another one: " + own); names.add(own);
      if (!l.groups[v.g]) fail(k, w + " unknown group " + v.g); if (v.on && !l.clues) { // a second capital: asked at the same country as the first one, with what it is the capital of
        const m = S.items[v.on[0]]; if (v.on.length !== 1 || !m || m.on || m.of !== v.of || !v.role || !m.role) fail(k, w + " second capital"); continue; }
      if (v.on) { // a clue: known areas, and a pair fits only what both clues have in common
        if (!l.clues || !v.on.length || new Set(v.on).size !== v.on.length || v.on.some(a => !S.items[a] || S.items[a].on)) fail(k, w + " areas"); if (v.sign ? !v.sign.every(s => /^[ogybrwtvd]$/.test(s[0]) && s[1]) : !v.img || !fs.existsSync(path.join(L, v.img))) fail(k, w + " picture missing"); if ((l.also?.[q] || []).some(a => v.on.includes(a) || !S.items[a])) fail(k, w + " also");
        if (v.two) { const [a, b] = v.two.map(c => S.items[c]?.on); if (v.two.length !== 2 || !a || !b) fail(k, w + " needs two clues"); else { const more = v.two.map((c, i) => [...[a, b][i], ...(l.also?.[c] || [])]), both = more[0].filter(x => more[1].includes(x)); if (a.length < 2 || b.length < 2) fail(k, w + ": one clue is enough"); if (v.on.length !== 1 || both.join() !== v.on.join()) fail(k, `${w}: both fit ${both}`); } }
        continue; }
      if (l.clues && !v.skip) fail(k, w + ": an area that is asked"); const p = v.d || v.line; if (!p || !/^M-?[\d.]+,-?[\d.]+L/.test(p) || /NaN|Inf/.test(p)) fail(k, w + " path");
      if (!v.l?.length || v.l.some(c => c[0] < v.b[0] - 1 || c[0] > v.b[2] + 1 || c[1] < v.b[1] - 1 || c[1] > v.b[3] + 1)) fail(k, w + " label outside");
      const room = l.dots ? 280 : /^japan/.test(k) ? 200 : 60; /* the world map opens without the empty far north */ if (v.b[0] < x0 - room || !v.t && v.b[1] < y0 - room || v.b[2] > x1 + room || v.b[3] > y1 + room || !v.t && (v.l[0][1] < y0 || v.l[0][1] > y1)) fail(k, w + " outside of the map");
      if ((l.ask === "image" || l.show === "image") && (v.img || !v.skip) && !v.sign) { const s = v.img && read(path.join(L, v.img)); if (!s) fail(k, w + " picture missing"); else { if (/\.svg$/.test(v.img) && !/<svg/.test(s)) fail(k, w + " is no SVG"); if (/<script|onload=|href="http/i.test(s)) fail(k, w + " SVG has scripts or outside links"); if (s.length > 60000) fail(k, `${w} picture is ${s.length / 1024 | 0} KB`); } for (const u of v.pics || []) if (!/<svg/.test(read(path.join(L, u)) || "")) fail(k, `${w} picture missing: ${u}`); if (l.icons && !v.pics?.length) fail(k, w + " has only a small picture"); }
      if (l.modes?.includes("flag") && (!v.t || v.img) && !fs.existsSync(path.join(L, v.img || "-"))) fail(k, w + " flag missing");
      if (l.show === "abbr" && !v.a) fail(k, w + " has no abbreviation");
    }
    if (S.fit && !(S.fit[0] >= x0 - 1 && S.fit[1] >= y0 - 1 && S.fit[2] <= x1 + 1 && S.fit[3] <= y1 + 1)) fail(k, l.id + " shows more than the map");
    for (const g in l.groups) { const G1 = l.groups[g]; if (!G1.n || G1.h === undefined || G1.s === undefined) fail(k, "group " + g); if (!ks.some(q => S.items[q].g === g)) fail(k, "empty group " + g); }
    for (const q in l.hints || {}) { if (!S.items[q]) fail(k, "hint for unknown item " + q); if (l.hints[q].length > 110) fail(k, `hint too long: ${q}`); if (l.ask === "name" && l.hints[q].includes(S.items[q]?.n)) fail(k, "hint repeats the name: " + q); }
    for (const f of l.mapFilter || []) { // map filter: ids, icons, only known items and none left out
      const ids = f.options.map(o => o.id), used = new Set(f.options.flatMap(o => [...o.items])), left = ks.filter(q => !used.has(q)); if (!/^\w+$/.test(f.id) || !f.label || new Set(ids).size !== ids.length) fail(k, "map filter " + f.id); if (left.length) fail(k, `map filter ${f.id}: in no option: ${left}`);
      for (const o of f.options) { if (!/^\w+$/.test(o.id) || !o.label || !/^</.test(o.icon || "")) fail(k, `map filter ${f.id}: option ${o.id}`); if (o.items.length < 2 || new Set(o.items).size !== o.items.length || o.items.some(q => !S.items[q])) fail(k, `map filter ${f.id}: items of ${o.id}`); }
    }
    if (l.ask === "number") { if (!C.formats || !C.parse) fail(k, "formats or parse missing"); else for (const q of ks) for (const s of C.formats(q, (a, b) => a)) { const own = /\{(\d+)\}/.exec(s); /* another number of the same area */ if (!s.includes("{}") && !(own && C.parse(own[1]) === q)) fail(k, "format without {}: " + s); }; }
  }
  console.log(`${k}: ${C.layers.map(l => `${l.id} ${Object.keys(D.layers[l.id]?.items || {}).length}`).join(", ")}, ${kb | 0} KB, index ${it.length / 1024 | 0} KB`); if (!n) fail(k, "empty");
}
if (!want.length) { // without a key: the overview has to know the same maps
  const box = { window: {} }; vm.createContext(box); vm.runInContext(read(path.join(L, "catalog.js")), box); const maps = box.window.LEARN_CATALOG.maps;
  const atlas = { window: {} }; vm.createContext(atlas); vm.runInContext(read(path.join(L, "atlas-data.js")), atlas); // the world map of the overview
  { const de = {}; read(path.join(L, "tools", "de", "ui.txt")).replace(/\r/g, "").split("\n").forEach((l, i, a) => { if (l.startsWith("= ")) de[a[i - 1]] = l.slice(2); }); const seen = {}; // the sentence of every view, see `say` in QUIZ.md
    for (const m of maps) for (const o of m.modes) { if (!o.say) { fail(m.key, `view ${o.id} has no sentence (say)`); continue; } for (const t of [o.say, de[o.say] || ""]) if (t.length < 20 || t.length > 100 || !/[?.]$/.test(t) || !t.includes("?")) fail(m.key, `sentence of ${o.id}: 20 to 100 letters with a question, in both languages: ${t}`); if (seen[m.key + o.say]) fail(m.key, "two views with the same sentence"); seen[m.key + o.say] = 1; } }
  { // how useful each view is: made by learn/tools/use.js from the plan. A new view needs a value there
    const b = { window: { LEARN_CATALOG: box.window.LEARN_CATALOG } }; vm.createContext(b); vm.runInContext(read(path.join(L, "use.js")), b); const use = b.window.LEARN_USE, views = maps.flatMap(m => m.modes.map(o => `${m.key}/${o.id}`)), have = Object.entries(use).flatMap(([k, l]) => Object.keys(l).map(o => `${k}/${o}`));
    for (const v of views) { const [k, o] = v.split("/"), u = use[k]?.[o]; if (!u || ![1, 2, 3].includes(u[0]) || !u[1] || u[1].length > 90) fail(v, "use.js: no value or no short reason, run learn/tools/use.js"); } for (const v of [...have, ...box.window.LEARN_CATALOG.start]) if (!views.includes(v)) fail(v, "use.js: no such view");
  }
  for (const m of maps) { const b = { window: {} }; vm.createContext(b); vm.runInContext("window.window = window;" + read(path.join(L, "index", m.key + ".js")).replace("(window.LEARN_INDEX ||= {})", "window.I = {}; window.I"), b); const I = b.window.I[m.key]; for (const o of m.modes) { const n = m.quiz ? (I.items[o.same || o.id] || []).filter(x => !I.skip?.[o.id]?.includes(x[0])).length : new Set(I.codes.map(c => c[0].slice(0, o.id)).filter(k => k.length === o.id)).size; if (o.n !== n) fail(m.key, `view ${o.id} asks ${n}, catalog.js says ${o.n}`); } }
  for (const m of maps) {
    if (m.country !== "World" && !atlas.window.LEARN_ATLAS.items[m.iso]) fail(m.key, "catalog: iso is no country of atlas-data.js");
    if (!fs.existsSync(path.join(G, m.page))) fail(m.key, "page missing: " + m.page); if (!m.quiz) continue; const p = cfgs[m.key]; if (!p) { fail(m.key, "no page with this key"); continue; }
    if (p.f !== m.page) fail(m.key, "catalog names another page"); if (p.C.id !== m.store) fail(m.key, "store differs from id"); if (p.C.country !== m.country) fail(m.key, "country differs");
    if (p.C.layers.map(l => l.id).join() !== m.modes.map(o => o.id).join()) fail(m.key, "modes differ from layers"); if (m.modes.some(o => !(o.lv >= 1 && o.lv <= 4))) fail(m.key, "a level says not how hard it is (lv)");
    const t = Object.keys((() => { const b = { window: {} }; vm.createContext(b); vm.runInContext(read(path.join(L, "index", m.key + ".js")).replace("(window.LEARN_INDEX ||= {})", "window.I = {}; window.I"), b); return b.window.I[m.key].thumb; })());
    for (const k of t) if (k && (!m.colours[k] || !p.C.layers.some(l => l.groups[k]?.h === m.colours[k][0] && l.groups[k].s === m.colours[k][1]))) fail(m.key, "color of the overview picture differs: " + k);
  }
  if (require(path.join(L, "tools", "parts.js")).build() !== read(path.join(L, "parts.js")).replace(/\r\n/g, "\n")) fail("parts.js", "out of date, run node learn/tools/parts.js");
  const ids = require(path.join(L, "tools", "mention_texts.js")); // places named in the texts, see "Names in texts" in QUIZ.md
  for (const k in cfgs) { const f = path.join(L, "places", k + ".js"); if (!fs.existsSync(f)) { fail(k, "learn/places/" + k + ".js missing"); continue; } if (/"id":"(\w+)"/.exec(read(f))?.[1] !== ids[k]) fail(k, "texts have changed since learn/places/" + k + ".js was made, run tools/mentions.py"); }
  for (const k in cfgs) if (!maps.some(m => m.key === k)) fail(k, "not in catalog.js");
}
if (!want.length) { const run = read(path.join(__dirname, "run.js")), groups = read(path.join(__dirname, "..", ".github", "workflows", "tests.yml")); // every suite runs on GitHub, and patch notes have a known kind
  for (const [, n] of run.split("const SUITES = {")[1].split("\n};")[0].matchAll(/(\w+): \["\w+\.js"/g)) if (!new RegExp(`suites:[^}]*\\b${n}\\b`).test(groups)) fail("run.js", `${n} is in no group of tests.yml`);
  for (const [, k] of read(path.join(L, "version.js")).matchAll(/\["(\w+)", "/g)) if (!/^(new|better|fixed)$/.test(k)) fail("version.js", `unknown kind ${k}`); }
if (!want.length) for (const m of require("../geoguessr/learn/tools/sources.js").check()) fail("sources", m); // the list of all sources and licenses
if (!want.length) { const T = require("../geoguessr/learn/tools/translate.js"); for (const l of T.LANGS) for (const m of T.check(l)) fail(l, m); } // the pages in other languages
if (!want.length) for (const f of fs.readdirSync(L).filter(f => f.endsWith(".css"))) for (const [, v] of read(path.join(L, f)).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/z-index:\s*([^;}]+)/g)) if (!/^(auto|var\(--z-[a-z]+\)|calc\(var\(--z-[a-z]+\) \+ 1\)|-1|0)(\s*!important)?$/.test(v.trim())) fail(f, `z-index:${v} has to be one of the layers in theme.css`); // see "Layout" in learn/QUIZ.md
if (!want.length) for (const m of require("../geoguessr/learn/tools/previews.js").check()) fail("link previews", m); // pictures, tags and the pages in go/
for (const f of fs.readdirSync(G).filter(f => /^learnable-.*\.html$/.test(f))) { // everything the engine of a quiz calls while it starts has to be there before it, or links to a duel break
  const s = [...read(path.join(G, f)).matchAll(/<script src="learn\/([\w/.-]+)/g)].map(m => m[1]), at = s.findIndex(x => /^(map-)?quiz\.js$/.test(x)); if (at < 0) continue;
  for (const x of ["lang", "unseen", "tips", "version", "sound", "duel", "round", "picker", "sync", "live", "history", "cosmetics", "collection", "friends"]) { const i = s.indexOf(x + ".js"); if (i < 0 || i > at) fail(f, `${x}.js has to be loaded before ${s[at]}`); }
}
for (const w of want) if (!seen.includes(w)) fail(w, "no page for it");
console.log(bad ? bad + " FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
