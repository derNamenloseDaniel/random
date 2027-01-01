/* Makes the pages in another language: geoguessr/<lang>/ from the English pages and scripts and the texts in tools/<lang>/. Nothing below geoguessr/<lang>/ is written by hand.
     node translate.js          writes the files of every language
     node translate.js check    writes nothing, exit 1 if something is out of date (tests/data_check.js does this too)
   Needs acorn (npm ci in tests/). It stops with a list when a text has no translation or a translation is no longer used.
   tools/<lang>/ui.txt     texts of the scripts
                pages.txt  texts of the pages, "## page" = only for that page
                data.txt   names, clues and labels in learn/data/ (world_cities.txt, russia_cities.txt: more cities, written by world_roads.py and russia_names.py)
                code.js    what is more than a text: grammar, words, exact places in the scripts
                not_text.txt  strings that nobody ever reads although their place in the code does not tell, "## friends.js" or "## states-usa" = where they stand
   Nothing stays English without a word: what is no text either stands at a place that says so (place() in texts.js) or in not_text.txt.
   What a page loads from learn/ comes from <lang>/learn/ if there is such a file, else from ../learn/. */
const fs = require("fs"), path = require("path"), vm = require("vm"), G = path.join(__dirname, "../.."), TESTS = path.join(G, "../tests/node_modules");
try { require("acorn"); } catch { process.env.NODE_PATH = [process.env.NODE_PATH, TESTS].filter(Boolean).join(path.delimiter); require("module").Module._initPaths(); }
const T = require("./texts.js"), PREVIEWS = require("./previews.js"), read = f => fs.readFileSync(path.join(G, f), "utf8").replace(/\r\n/g, "\n"), hash = s => require("crypto").createHash("sha1").update(s).digest("hex").slice(0, 6);
const PICTURES = [[/(["`]|src=")learn\/(?=" \+|\$\{)/g, "$1../learn/"]], SHARED = { quiz: PICTURES, teach: PICTURES, look: PICTURES, "daily-page": PICTURES, overview: [['`learn/index/${m.key}.js', '`${OWN_INDEX.includes(m.key) ? "" : "../"}learn/index/${m.key}.js']] }; // the pictures and the other lists stay where they are
const NO_TEXT = ["atlas-data", "lang", "parts"], BOTH = ["lang"] /* knows all languages itself: only looked through */, SCRIPTS = fs.readdirSync(path.join(G, "learn")).filter(f => /\.js$/.test(f)).map(f => f.slice(0, -3)).filter(f => !NO_TEXT.includes(f)); // every script, so a new one cannot be forgotten. Without texts: outlines, the switch of the language, names of parts (parts.js makes the German ones)
const PAGES = fs.readdirSync(G).filter(f => /^(learnable-.*|patch-notes|imprint|privacy)\.html$/.test(f)), nameOf = f => f.replace(/^learnable-|\.html$/g, "");
const NOTE = (what, lang) => `made by learn/tools/translate.js from ${what} and learn/tools/${lang}/, do not edit`;

function pairs(file) { // {section: {English: other}}
  const out = { "*": {} }, L = fs.readFileSync(file, "utf8").split(/\r?\n/); let s = "*";
  for (let i = 0; i < L.length; i++) {
    if (!L[i].trim()) continue; if (/^## /.test(L[i])) { out[s = L[i].slice(3).trim()] ||= {}; continue; } if (/^# /.test(L[i])) continue;
    const k = L[i].replace(/\\n/g, "\n"), v = L[++i]; if (v === undefined || v[0] !== "=") throw Error(`${path.basename(file)}:${i + 1}: "=" expected after ${k}`);
    if (k in out[s] && out[s][k] !== (v.slice(2) || k)) throw Error(`${path.basename(file)}:${i}: twice: ${k}`); out[s][k] = v.slice(2) || k;
  }
  return out;
}
const run = (code, w) => vm.runInContext(code, w), world = () => { const w = {}; w.window = w; return vm.createContext(w); };

/* not_text.txt: "## <script>.js" or "## <page>", then one string per line, sorted. "3x done": it stands there three times. One more is told too, so a word that is a class today cannot quietly be a text tomorrow */
const short = k => { k = k.replace(/\n/g, "\\n").replace(/\?v=\d+/g, "?v="); /* the number of a version goes up by itself */ return k.length > 100 ? `${k.slice(0, 80)}...#${hash(k)}` : k; };
function notText(file) {
  const all = new Map(), seen = new Map(), bad = []; let s = "", last = "";
  for (const [i, l] of fs.readFileSync(file, "utf8").split(/\r?\n/).entries()) {
    if (!l.trim() || l.startsWith("# ")) continue; if (l.startsWith("## ")) { s = l.slice(3).trim(); last = ""; if (all.has(s)) bad.push(`not_text.txt:${i + 1}: twice: ## ${s}`); else all.set(s, new Map()); continue; }
    const [, n, k] = /^(?:(\d+)x )?(.*)$/.exec(l); if (k <= last) bad.push(`not_text.txt:${i + 1}: ${k === last ? "twice" : "not sorted"}: ${k}`); last = k; all.get(s).set(k, +(n || 1));
  }
  return {
    has(where, k) { k = short(k); if (!all.get(where)?.has(k)) return false; if (!seen.has(where)) seen.set(where, new Map()); const m = seen.get(where); m.set(k, (m.get(k) || 0) + 1); return true; },
    left() { for (const [w, m] of all) for (const [k, n] of m) { const now = seen.get(w)?.get(k) || 0; if (!now) bad.push(`not_text.txt: no longer used, ${w}: ${k}`); else if (now !== n) bad.push(`not_text.txt: missing, ${w}: "${k}" stands there ${now} times, the list says ${n}. If the new one is no text: ${now > 1 ? now + "x " : ""}${k}`); } return bad; }
  };
}
const META = /^(width=device-width\b.*|summary_large_image|image\/\w+|website)$/; // in the head of a page
const wordy = k => /\p{L}{2}/u.test(k.replace(/(^|\s)\.[a-z]{2}(?=\s|$)/g, "")); // ".ad = +376" has no word in it
const LINK = /^https?:\/\/\S+$/;
/* properties of a page that hold ids, search words or addresses: {layer: "state"}, {pick: ["AC", "AM"]}, {same: {tokyo: ["chubu"]}} */
const IDS = /^(key|id|search|ask|show|shade|layer|keys|page|url|store|on|on2|modes|same|items|pick|zones|shield|also|g|href|src|altStyle|task2|formats|near2|about2)$/, PER_KEY = /^(same|also)$/;
const isId = prop => { const ps = prop.split("."); return IDS.test(ps.at(-1)) && !/^(groups|parts|marks)$/.test(ps.at(-2)) /* a group may be called "g" */ || PER_KEY.test(ps.at(-2)); };
const WORD = /^(unit|clues|areas|thing|word|rel|stateWord|about|intro|html|lead|ch|play|read)$/i; // properties of a page where one small word is a text: {unit: ["state", "states"]}
const ofWorld = name => /-world$|^daily$/.test(name); // other maps of the world: the countries are translated once, for the world quiz
const SAME = new Set("Belarus,Belize,Chile,Ecuador,Eswatini,Guatemala,Guyana,Lesotho,Malaysia,Namibia,Peru,Portugal,Suriname,Taiwan,Ukraine,Uruguay".split(",")); // countries with the same name in German

function build(lang) {
  const dir = path.join(__dirname, lang), ui = pairs(path.join(dir, "ui.txt")), pg = pairs(path.join(dir, "pages.txt")), dt = pairs(path.join(dir, "data.txt")), code = require(path.join(dir, "code.js")), none = notText(path.join(dir, "not_text.txt")), judge = require("./english.js")(lang);
  for (const f of ["world_cities.txt", "russia_cities.txt"]) { const c = path.join(dir, f); if (fs.existsSync(c)) for (const [pg, o] of Object.entries(pairs(c))) dt[pg] = { ...o, ...dt[pg] }; } // cities of the road maps, written by a tool: data.txt comes first
  const out = {}, bad = [], labels = {}, used = new Set(), hit = (src, sec, k) => { used.add(src + "\0" + sec + "\0" + k); return true; };
  const look = (k, ...ds) => { for (const [n, d, s] of ds) if (d[s] && Object.hasOwn(d[s], k)) { hit(n, s, k); return d[s][k]; } }; // the first dictionary that has it
  const grammar = s => s.replace(/\{([A-Za-z]+):(\d)\}/g, "{=_de.$1($$$2)}".replace("_de", "_" + lang));
  const edit = (s, list, where) => { for (const [a, b] of list || []) { const n = typeof a === "string" ? s.split(a).length - 1 : (s.match(a) || []).length; if (!n) bad.push(where ? `${lang}/code.js: not found in ${where}: ${a}` : `translate.js: not found: ${a}`); s = typeof a === "string" ? s.replaceAll(a, () => b) : s.replace(a, b); } return s; };

  /* scripts */
  for (const f of SCRIPTS) {
    const js = f + ".js", src = read(`learn/${js}`), open = [], gone = [];
    const s = T.put(src, t => {
      const small = /^[a-z-]+$/.test(t.key), word = t.whole && small; if (word && t.safe) return null; // one small word that is a whole string can be a class or a key ("done"): if it is a text, it stands below "## <script>" in ui.txt, or its place in code.js
      const v = word ? look(t.key, ["ui", ui, js]) : look(t.key, ["ui", ui, js], ["ui", ui, "*"], ...(small ? [] : [["pages", pg, "*"], ["data", dt, "*"]])); if (v === undefined) { if (!t.safe) open.push(t); return null; } return code.keep?.(t, f) ? null : grammar(v);
    }, gone);
    const anew = (code.scripts[f] || []).flatMap(([a, b]) => typeof a === "string" ? [...src.matchAll(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))].map(m => [m.index, m.index + a.length, b]) : [...src.matchAll(new RegExp(a, a.flags.replace("g", "") + "g"))].map(m => [m.index, m.index + m[0].length, b])); // the places that code.js writes anew
    const others = t => gone.some(([a, b]) => a <= t.from && t.to <= b) || anew.some(([a, b, v]) => a <= t.from && t.to <= b && !v.includes(t.whole ? t.quote + t.lead + t.key + t.tail + t.quote : t.key));
    for (const t of open) if (!others(t) && !LINK.test(t.key) && (t.html || !none.has(js, t.key))) bad.push(`ui.txt: missing, ${js}: ${t.key.replace(/\n/g, "\\n")}`);
    out[`learn/${f}.js`] = edit(edit(s, code.scripts[f], f + ".js"), SHARED[f]);
  }
  for (const f of BOTH) for (const t of T.find(read(`learn/${f}.js`))) if (!t.safe && !LINK.test(t.key) && !none.has(f + ".js", t.key)) bad.push(`not_text.txt: missing, ${f}.js: ${t.key}. This script is the same in every language: it has to bring its words for each of them`);
  out["learn/words.js"] = code.words.trim() + "\n";

  /* pages */
  const raw = {};
  for (const f of PAGES) {
    const name = nameOf(f), html = PREVIEWS.bare(read(f)), w = world(); for (const m of html.matchAll(/<script src="(learn\/(?:data|geo)\/[^"?]*)/g)) run(read(m[1]), w); const key = /learn\/data\/([\w-]+)\.js/.exec(html)?.[1];
    let p = T.page(html, (kind, s) => {
      const say = t => {
        if (kind === "js" ? isId(t.prop) || LINK.test(t.key) || t.safe && t.whole && /^[a-z-]+$/.test(t.key) : /^width=/.test(t.key)) return null; if (!t.safe && none.has(name, t.key)) return null;
        const word = kind === "js" && t.whole && /^[a-z-]+$/.test(t.key) && !t.prop.split(".").slice(-2).some(p => WORD.test(p));
        const v = word ? look(t.key, ["pages", pg, name]) : look(t.key, ["pages", pg, name], ["pages", pg, "*"], ["data", dt, "*"], name === "world" ? ["data", dt, name] : ["data", {}, ""]) ?? (ofWorld(name) ? look(t.key, ["data", dt, "world"]) : undefined);
        if (v === undefined) { if (!t.safe) bad.push(`pages.txt: missing, ${name}: ${t.key.replace(/\n/g, "\\n")}`); return null; }
        return kind === "js" && /\.lesson\.t$/.test(t.prop) && v !== t.key ? { raw: `${v}${t.quote}, en:${t.quote}${t.key}` } : grammar(v); }; // the English title of a step is the name its progress is saved under
      if (kind === "js") return T.put(s, say);
      const L = T.htmlTexts(s).map(t => ({ ...t, v: say({ ...t, prop: "", safe: "" }) })).filter(t => t.v).reverse(); for (const t of L) s = s.slice(0, t.from) + t.v + s.slice(t.from + t.key.length); return s;
    });
    p = edit(p, code.pages?.[name], f);
    if (w.LEARN_DATA && !w.LEARN_DATA.lands /* knows its names in both languages */) { // the names and clues in the data: only what is different
      let own; // labels that are different on this page
      const diff = (v, k, at) => { if (typeof v === "string") { if (/^(cities|towns)$/.test(k) && /^(Argentina|Belgium|Colombia|Denmark|Mexico)$/.test(v)) return; /* towns with the name of a country */ const find = v => look(v, ["data", dt, name], ["data", dt, "*"], ofWorld(name) || k === "names" && !/usa/.test(name) ? ["data", dt, "world"] : ["data", {}, ""]), list = !/[.!?;:]/.test(v) && v.split(", "), one = code.value?.(v, k, name) ?? find(v), r = one ?? (list.length > 1 && list.some(x => find(x)) ? list.map(x => find(x) ?? x).join(", ") /* "Cape Town, Stellenbosch" */ : undefined) /* neighbors: the names of the world map. Georgia is a state in the USA */; if (k === "names" && r === undefined && v.length > 2 && !SAME.has(v)) bad.push(`data.txt: missing, neighbor in ${name}: ${v}`); else if (r === undefined && !/^(alt|e|f|r)$/.test(k) /* what one can type, endings, groups */ && !LINK.test(v) && !code.said?.(v, k, name)) for (const x of list.length > 1 ? list : [v]) if (judge(x) && !none.has("data " + name, x)) bad.push(`data.txt: missing, ${name}: ${x}`); return r === undefined || r === v ? undefined : r; }
        if (Array.isArray(v) && k === "more") { const o = {}; v.forEach(([a, b], i) => { const mine = look(a, ["data", dt, name]); if (mine) (own ||= {})[a] = mine; else (labels[a] = look(a, ["data", dt, "*"])) ?? bad.push(`data.txt: missing, label in ${name}: ${a}`); const r = diff(String(b), "more:" + a); if (r !== undefined) o[i] = { 1: r }; }); return Object.keys(o).length ? o : undefined; }
        if (!v || typeof v !== "object") return; const o = {}; for (const q in v) if (!/^(d|line|img|draw|pics|g|a|b|l|on|also|two|vs|k|rivers)$/.test(q) /* rivers: only their lines are drawn */ && !(v.two && q === "n")) { const r = diff(v[q], Array.isArray(v) ? k : q); if (r !== undefined) o[q] = r; }
        if (v.two) { const I = w.LEARN_DATA.layers.clue.items; o.n = v.two.map(q => look(I[q].n, ["data", dt, name]) ?? I[q].n).join(" + "); } // a pair is named after its two clues
        if (o.n && v.a && !Array.isArray(v) && (name === "world" || ofWorld(name))) o.alt = [...new Set([...(v.alt || []), v.n.toLowerCase()])]; return Object.keys(o).length ? o : undefined; };
      const say = x => { const v = look(x, ["data", dt, name], ["data", dt, "*"]); if (v === undefined && wordy(x) && !none.has("data " + name, x)) bad.push(`data.txt: missing, ${name}: ${x}`); return v; }, photos = {}; // what stands beside a real photo: d and the texts of its rings m
      for (const [l, o] of Object.entries(w.LEARN_PHOTOS || {})) for (const [k, a] of Object.entries(o)) a.forEach((p, i) => { const r = {}; if (p.d) r.d = say(p.d); if (/^public domain$/i.test(p.lic)) r.lic = say(p.lic); (p.m || []).forEach((x, n) => { (r.m ||= {})[n] = { 4: say(x[4]) }; }); if (Object.keys(r).length) ((photos[l] ||= {})[k] ||= {})[i] = r; });
      for (const l of Object.values(w.LEARN_DATA.layers || {})) for (const v of Object.values(l.items)) for (const q of ["hint", "p", "role", "fh"]) if (v[q] && look(v[q], ["data", dt, name], ["data", dt, "*"]) === undefined && wordy(v[q]) && !none.has("data " + name, v[q])) bad.push(`data.txt: missing, ${name}: ${v[q]}`);
      if (/^(bollards|chevrons|plates|poles|road-lines|pairs)-world$/.test(name)) for (const l of Object.values(w.LEARN_DATA.layers)) for (const v of Object.values(l.items)) if (v.on && !v.two && !/world-writing/.test(v.img) /* words of the country itself */) for (const x of [v.n, v.but, v.src?.[0]]) if (x && look(x, ["data", dt, name], ["data", dt, "*"]) === undefined && wordy(x) && !none.has(name, x) && !/^Plonk It/.test(x)) bad.push(`data.txt: missing, ${name}: ${x}`); // clues of the world: name, exception, source
      if (/^clues/.test(name)) for (const v of Object.values(w.LEARN_DATA.layers).flatMap(l => Object.values(l.items))) if (v.on && v.hint && look(v.n, ["data", dt, name]) === undefined && wordy(v.n) && !none.has(name, v.n)) bad.push(`data.txt: missing, ${name}: ${v.n}`);
      const pl = path.join(G, "learn/places", key + ".js"), also = {}; // names in the texts that the German ones write differently
      if (fs.existsSync(pl)) { run(fs.readFileSync(pl, "utf8"), w); const P = w.LEARN_PLACES; for (const n of new Set([P.all, ...Object.values(P.at || {})].flatMap(o => Object.keys(o)))) { const v = Object.hasOwn(code.NAMES, n) ? code.NAMES[n] : code.PLACES?.[name.replace("phone-codes-", "")]?.[n] ?? look(n, ["data", dt, name], ["data", dt, "*"], ["data", ofWorld(name) ? dt : {}, "world"]); if (v && v !== n) also[n] = v; } }
      const o = {}; for (const g of ["LEARN_DATA", "LEARN_GEO"]) { const r = w[g] && diff(w[g], "", g); if (r) o[g] = r; } if (Object.keys(photos).length) o.LEARN_PHOTOS = photos; if (Object.keys(also).length) o.also = also; if (own) o.labels = own; if (Object.keys(o).length) { out[`learn/names/${key}.js`] = `/* ${NOTE(`learn/data/${key}.js`, lang)} */\n_${lang}.names(${JSON.stringify(o)});\n`; }
    }
    raw[f] = { html: p, key };
  }
  for (const [a, b] of Object.entries(code.labels || {})) labels[a] = b; out["learn/words.js"] = out["learn/words.js"].replace("/*LABELS*/{}", () => JSON.stringify(labels));
  { const f = "sources.html"; if (fs.existsSync(path.join(G, f))) raw[f] = { html: require("./sources.js").build(p => raw[p].html, k => look(k, ["pages", pg, "sources"], ["pages", pg, "*"]) ?? (bad.push(`pages.txt: missing, sources: ${k}`), k), k => [...Object.values(dt), ...Object.values(pg)].find(d => Object.hasOwn(d, k))?.[k] ?? k) }; } // all sources and licenses, from the texts of the maps
  /* small lists for the overview: the search and the parts */
  for (const f of fs.readdirSync(path.join(G, "learn/index"))) { const w = world(), key = f.slice(0, -3), page = nameOf(PAGES.find(p => raw[p].key === key) || "learnable-x.html"); if (/documentElement\.lang/.test(read("learn/index/" + f))) continue; /* this list knows both languages */ run(read("learn/index/" + f), w); let n = 0; const I = w.LEARN_INDEX[key]; for (const l of Object.values(I.items || {})) for (const v of l) for (const i of [1, 2]) { const find = x => look(x, ["data", dt, page], ["data", dt, "*"], ["data", ofWorld(page) ? dt : {}, "world"]), list = typeof v[i] === "string" ? v[i].split(", ") : [], r = typeof v[i] === "string" && v[i].length > 2 && (find(v[i]) ?? code.value?.(v[i], "n", page) ?? (list.some(x => find(x)) ? list.map(x => find(x) ?? x).join(", ") : undefined) ?? (v[i].includes(" + ") ? v[i].split(" + ").map(x => find(x) ?? find(x[0].toUpperCase() + x.slice(1)) ?? x).join(" + ") : undefined)) /* the same rules as for the data, a pair is named after its two clues */; if (r && r !== v[i]) { v[i] = r; n++; } } if (n) out["learn/index/" + f] = `(window.LEARN_INDEX ||= {})[${JSON.stringify(key)}] = ${JSON.stringify(I)};\n`; }
  out["learn/parts.js"] = require("./parts.js").build(f => f.startsWith("learn/") ? read(f) : raw[f].html);
  const own = Object.keys(out).filter(f => /^learn\/index\//.test(f)).map(f => f.slice(12, -3)); out["learn/overview.js"] = out["learn/overview.js"].replace("OWN_INDEX", JSON.stringify(own));

  /* what a page loads: its own file with its hash, else the shared one */
  for (const f in out) if (f.startsWith("learn/") && !out[f].startsWith("/* made")) out[f] = `/* ${NOTE(fs.existsSync(path.join(G, f)) ? f : `learn/tools/${lang}/code.js`, lang)} */\n${out[f]}`;
  for (const f of Object.keys(raw)) {
    const { key } = raw[f]; let h = raw[f].html.replace('<html lang="en">', `<html lang="${lang}">`).replace(/<!DOCTYPE html>/, `<!DOCTYPE html>\n<!-- ${NOTE(f, lang)} -->`).replace(/<link rel="alternate"[^>]*>/, `<link rel="alternate" hreflang="en" href="../${f}">`);
    if (out[`learn/names/${key}.js`]) h = h.replace(/<script src="learn\/data\/[\w-]+\.js[^>]*><\/script>/, m => `${m}<script src="learn/names/${key}.js"></script>`).replace(/<script src="learn\/(?:map-)?quiz\.js/, m => `<script>_${lang}.names()</script>${m}`); // some pages use the names at once, the map comes later
    h = h.replace(/<script src="learn\/catalog\.js/, m => `<script src="learn/words.js"></script>${m}`);
    h = h.replace(/(src|href)="(learn\/[^"?]+)(\?v=\d+)?"/g, (m, a, p, v) => out[p] ? `${a}="${p}?v=${hash(out[p])}"` : `${a}="../${p}${v || ""}"`);
    out[f] = PREVIEWS.put(h, f, lang); // title, description and picture of the link preview
  }
  Object.assign(out, PREVIEWS.viewPages(lang, f => out[f])); // every view under its own address
  for (const [n, d] of [["ui", ui], ["pages", pg], ["data", dt]]) for (const s in d) for (const k in d[s]) if (!used.has(n + "\0" + s + "\0" + k)) bad.push(`${n}.txt: no longer used${s === "*" ? "" : `, ${s}`}: ${k.replace(/\n/g, "\\n")}`);
  /* what came out, once more as a reader sees it: the texts of the pages with their title and description, and the files that bring both languages along */
  const read2 = (where, l) => { for (const x of new Set(l)) { if (LINK.test(x) || META.test(x)) continue; const why = judge(x.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")); if (why && !none.has(where, x)) bad.push(`still English, ${where}: ${x.slice(0, 200)} (${why})`); } };
  for (const f in out) if (f.endsWith(".html")) T.page(out[f], (kind, s) => { if (kind === "html") read2("made pages", T.htmlTexts(s).map(t => t.key)); return s; });
  bad.push(...none.left()); return { out, bad };
}
const HELP = `
What to do about "missing": can anybody read it on the page?
  yes: two lines in tools/<lang>/ui.txt or pages.txt, the English text and "= " with the other language. One small word of a script ("done"): below "## <script>.js" in ui.txt, it is translated everywhere in that script. If it is a class there too: its place in code.js, scripts.
  no (a class, an id, a key): one line below "## <script>.js" or "## <page>" in tools/<lang>/not_text.txt, sorted. Between tags or in title="..." everybody reads it, there only a translation helps ("OK", "= OK" if it is the same word).`;
function files(dir, at = "") { return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name), at + e.name + "/") : [at + e.name]) : []; }
const LANGS = fs.readdirSync(__dirname, { withFileTypes: true }).filter(e => e.isDirectory() && fs.existsSync(path.join(__dirname, e.name, "code.js"))).map(e => e.name);
function check(lang) { const { out, bad } = build(lang), dir = path.join(G, lang), old = new Set(files(dir)); for (const f in out) { if (!old.delete(f)) bad.push(`${lang}/${f}: missing, run translate.js`); else if (fs.readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n") !== out[f]) bad.push(`${lang}/${f}: out of date, run translate.js`); } for (const f of old) bad.push(`${lang}/${f}: nothing makes this file`); return bad; }
module.exports = { build, check, LANGS };
if (require.main === module && process.argv[2] !== "check") PREVIEWS.saveViews(); // the English pages of the views
if (require.main === module) for (const lang of LANGS) {
  if (process.argv[2] === "check") { const bad = check(lang); if (bad.some(b => /^\w+\.txt: missing, /.test(b))) console.log(HELP); console.log(bad.join("\n") || `${lang}: up to date`); if (bad.length) process.exitCode = 1; continue; }
  const { out, bad } = build(lang), dir = path.join(G, lang), old = new Set(files(dir)); if (bad.some(b => /^\w+\.txt: missing, /.test(b))) console.log(HELP); console.log(bad.join("\n")); if (bad.length) process.exitCode = 1;
  for (const f in out) { const p = path.join(dir, f); old.delete(f); fs.mkdirSync(path.dirname(p), { recursive: true }); if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== out[f]) fs.writeFileSync(p, out[f]); } for (const f of old) fs.rmSync(path.join(dir, f)); // what the last run made and this one does not
  console.log(`${lang}: ${Object.keys(out).length} files, ${bad.length} problems`);
}
