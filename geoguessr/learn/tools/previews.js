/* Link previews: what Discord, WhatsApp, Slack and others show for a shared link. Every view of a quiz has a title, a description and a picture, in every language.
     node previews.js                    makes everything that is missing or out of date: pictures, tags of the pages, the small pages in go/, the pages in other languages
     node previews.js <page> [view]      makes the pictures of this page again, after its shapes or colors have changed: node previews.js provinces-peru
     node previews.js all                all pictures again
     node previews.js check              writes nothing, exit 1 if something is out of date (tests/data_check.js does this too, no browser needed)
   Texts: `views` in window.LEARN of the page, German as always in tools/de/pages.txt. Overview and patch notes: their own <title> and description.
   Pictures: preview/<lang>/<page>-<view>.jpg, drawn by previews.html from the shapes and colors of the page itself. preview/made.json says what each one was made from.
   <page>-<view>.html beside the real page, the first view without its name (world.html, world-side.html, de/world-side.html): GitHub Pages sends the same file for every ?mode=, and who makes a preview runs no script. So every view has a page of its own: a copy of
   the real one with its own tags. The address bar and everything that is shared use them, see "the address" in history.js. translate.js writes them again whenever it runs, in every language. Never edit them, never link to them by hand.
   go/<page>-<view>.html: links that were shared before 1.56 lead to these pages.
   go/friend.html: the link of a friend request. It leads to the overview, what is behind the # is never sent to a server: the preview cannot say whose request it is.
   Needs Chrome and the packages of tests/ (npm ci there), see tests/browser.js: CHROME=<path> chooses a browser. */
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto"), G = path.join(__dirname, "../.."), SITE = require("./site.js").at;
const FRIEND = { en: { title: "You have a friend request", text: "Open the link to accept. You then see each other’s progress and can challenge each other to duels.", open: "Open" }, de: { title: "Du hast eine Freundesanfrage", text: "Öffne den Link und nimm an. Dann seht ihr euren Fortschritt und könnt euch zum Duell herausfordern.", open: "Öffnen" } }, friend = lang => ({ page: "learnable-overview.html", lang, v: { id: "friend", file: "friend", to: "learnable-overview.html", faces: ["panda", "fox"], ...FRIEND[lang] } });
const POINTS = /\/daily-\d+\.jpg$/; // made by daily_previews.py
const LOOK = 2; // raise it when previews.html changes: all pictures are made again
const LANG = { en: { locale: "en_US", site: "Learnable maps", areas: "areas", open: "Open the map" }, de: { locale: "de_DE", site: "Learnable maps", areas: "Gebiete", open: "Karte öffnen" } };
const MARK = /<!-- previews\.js -->\n[\s\S]*?<!-- \/previews\.js -->\n/, PAGES = () => fs.readdirSync(G).filter(f => /^(learnable-.*|patch-notes)\.html$/.test(f));
const file = f => fs.readFileSync(path.join(G, f), "utf8").replace(/\r\n/g, "\n"), hash = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 8), esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const nameOf = page => page.replace(/^learnable-|\.html$/g, ""), un = s => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&");

/* the views of a page: [{id, title, text, n, unit, parts}]. html: the page, in any language. parts: [{id, title, text}], the parts with a page of their own: `parts` of the view in catalog.js, title and text from `part` of the view */
const CATALOG = (() => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(file("learn/catalog.js"), w); return w.LEARN_CATALOG; })(), partsOf = (key, id) => { const m = CATALOG.maps.find(m => m.key === key), p = m?.modes.find(o => String(o.id) === String(id))?.parts; return p === "lands" ? m.lands.split(" ") : p ? CATALOG[p] : []; };
const kept = new Map(); // the shapes are the same in every language
function data(html) { const fs = [...html.matchAll(/src="(?:\.\.\/)?(learn\/data\/[^"?]+)/g)].map(x => x[1]).filter(f => !/-photos\.js$/.test(f)), k = fs.join(); if (!kept.has(k)) kept.set(k, fs.map(file).join("\n")); return kept.get(k); }
function views(html, lang) {
  if (!/window\.LEARN = \{/.test(html)) { const own = html.replace(MARK, ""); return [{ id: "", title: un(/<title>(.*?)<\/title>/.exec(own)[1]), text: un(/name="description" content="(.*?)"/.exec(own)[1]) }]; }
  const w = {}; w.window = w; vm.createContext(w); vm.runInContext(data(html), w); vm.runInContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]).find(x => /window\.LEARN\s*=/.test(x)), w);
  const C = w.LEARN, D = w.LEARN_DATA; return (C.layers || [2, 3].map(id => ({ id, unit: ["", LANG[lang].areas] }))).map(l => {
    const v = C.views?.[l.id]; if (!v) throw Error(`${C.key}: no title and text for the view ${l.id}, see "Link previews" in QUIZ.md`);
    const n = v.count > 0 ? v.count : Object.values(C.layers ? D.layers[l.id].items : D["r" + l.id]).filter(x => !x.skip).length;
    const parts = partsOf(C.key, l.id).map(g => { const name = l.groups[g]?.n, count = Object.values(D.layers[l.id].items).filter(x => x.g === g && !x.skip).length; if (!name || !count || !v.part) throw Error(`${C.key}: the view ${l.id} has no part ${g}, or no title for its parts, see "Link previews" in QUIZ.md`); const say = t => t.replaceAll("{part}", name).replaceAll("{n}", count); return { id: g, title: say(v.part.title), text: say(v.part.text) }; });
    return { parts, whole: v.part?.title.replace(/: \{part\}$/, ""), id: String(l.id), title: v.title, text: v.text.replaceAll("{n}", n), n: v.count === false ? undefined : n, unit: v.unit || l.unit[1] };
  });
}
const picture = (page, v, lang) => `learn/preview/${lang}/${nameOf(page)}${v.id && "-" + v.id}.jpg`, under = lang => lang === "en" ? "" : lang + "/", go = (page, v, lang) => `go/${under(lang)}${v.file || `${nameOf(page)}-${v.id}`}.html`, own = (page, v, first, part) => `${nameOf(page)}${first ? "" : "-" + v.id}${part ? "-" + part.id.toLowerCase() : ""}.html`,
  landsOf = v => ({ id: v.id + "-lands", title: v.whole, text: v.text, n: v.n, unit: v.unit, lands: v.parts.map(p => p.id) }), pictureOf = v => /^[A-Z]{2}$/.test(v.parts[0]?.id) ? landsOf(v) : v /* parts share the picture of their view. The map of one country would be wrong for all others: they have one of the world */, of = (v, lang) => hash(JSON.stringify([LOOK, v.title, v.n, v.unit, ...(lang === "en" ? [] : [LANG[lang].site])]));

/* the tags of one address. The number behind the picture is its content: the messengers keep pictures for a long time */
function tags(page, v, lang, address, pic = v) { // pic: the view whose picture it is
  const p = picture(page, pic, lang), f = path.join(G, p), img = SITE + p + (fs.existsSync(f) ? "?v=" + hash(fs.readFileSync(f)) : ""), og = (k, x) => `<meta property="og:${k}" content="${esc(x)}">\n`, alt = pic.n ? `${pic.title}, ${pic.n} ${pic.unit}` : pic.title;
  return og("type", "website") + og("site_name", LANG[lang].site) + og("locale", LANG[lang].locale) + og("title", v.title) + og("description", v.text) + og("url", SITE + address) + og("image", img) + og("image:type", "image/jpeg") + og("image:width", 1200) + og("image:height", 630) + og("image:alt", alt) + '<meta name="twitter:card" content="summary_large_image">\n';
}
const head = v => `<title>${esc(v.title)}</title>\n<meta name="description" content="${esc(v.text)}">\n`;
/* the page with its tags, which name the first view: that is what a new visitor sees. Without a block of tags it gets one below the description */
function put(html, page, lang) {
  if (!MARK.test(html)) html = html.replace(/<meta name="description"[^>]*>\n/, m => m + "<!-- previews.js -->\n<!-- /previews.js -->\n"); const v = views(html, lang)[0];
  return html.replace(MARK, () => `<!-- previews.js -->\n${v.id ? head(v) : ""}${tags(page, v, lang, (lang === "en" ? "" : lang + "/") + page)}<!-- /previews.js -->\n`);
}
const bare = html => html.replace(MARK, "<!-- previews.js -->\n<!-- /previews.js -->\n"); // for translate.js: the English tags are no texts of the page
function goPage(page, v, lang) {
  const to = (lang === "en" ? "../" : `../../${lang}/`) + (v.to || own(page, v)); // no meta refresh: a robot could follow it and lose what is behind the ?
  return `<!DOCTYPE html>\n<!-- made by learn/tools/previews.js, do not edit -->\n<html lang="${lang}"><head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n${head(v)}${tags(page, v, lang, go(page, v, lang))}<meta name="robots" content="noindex">\n`
    + `<script>location.replace("${to}" + location.search + location.hash);</script>\n</head><body>\n<h1>${esc(v.title)}</h1>\n<p>${esc(v.text)}</p>\n<p><a href="${to}">${v.open || LANG[lang].open}</a></p>\n</body></html>\n`;
}
/* the pages of all views in one language: {name: html}. html(page): the finished page in this language */
const VIEWPAGE = "<!-- a view, made by learn/tools/previews.js, do not edit -->";
function viewPages(lang, html) {
  const out = {}; for (const page of PAGES()) { const t = html(page).replace(/\r\n/g, "\n"), all = views(t, lang); if (!all[0].id) { const short = /^learnable-((?:party|daily)\.html)$/.exec(page)?.[1]; if (short) out[short] = t.replace(/<!DOCTYPE html>\n(<!--.*-->\n)?/, `<!DOCTYPE html>\n${VIEWPAGE}\n`).replace(/<html lang="\w+">/, `<html lang="${lang}" data-page="${page}">`).replace("<!-- /previews.js -->", '<meta name="robots" content="noindex">\n<!-- /previews.js -->').replace(/(<link rel="alternate"[^>]*href="(?:\w+|\.\.)\/)[^"]*/, (m, a) => a + short); /* its short address: /party */ continue; } all.forEach((v, i) => { for (const part of [null, ...v.parts]) { const f = own(page, v, !i, part), s = part || v; if (out[f] || /^(index|patch-notes|learnable-.*)\.html$/.test(f)) throw Error(`${f}: two pages with this name`);
    out[f] = t.replace(/<!DOCTYPE html>\n(<!--.*-->\n)?/, `<!DOCTYPE html>\n${VIEWPAGE}\n`).replace(/<html lang="\w+">/, `<html lang="${lang}" data-page="${page}" data-view="${v.id}"${part ? ` data-set="${part.id}"` : ""}>`).replace(MARK, () => `<!-- previews.js -->\n${head(s)}${tags(page, s, lang, under(lang) + f, part ? pictureOf(v) : v)}<meta name="robots" content="noindex">\n<!-- /previews.js -->\n`).replace(/(<link rel="alternate"[^>]*href="(?:\w+|\.\.)\/)[^"]*/, (m, a) => a + f); } }); }
  return out;
}
const english = () => viewPages("en", page => put(file(page), page, "en")), written = () => fs.readdirSync(G).filter(f => f.endsWith(".html") && file(f).includes(VIEWPAGE)); // the English ones. The others belong to translate.js
function saveViews() { const pages = english(); for (const f of written()) if (!pages[f]) fs.rmSync(path.join(G, f)); for (const f in pages) if (!fs.existsSync(path.join(G, f)) || file(f) !== pages[f]) { if (fs.existsSync(path.join(G, f)) && !file(f).includes(VIEWPAGE)) throw Error(`${f}: there is another page with this name`); fs.writeFileSync(path.join(G, f), pages[f]); } return Object.keys(pages).length; }
/* every address with a preview, in every language: [{page, lang, v, first}] */
function list() {
  const T = require("./translate.js"), out = []; for (const lang of ["en", ...T.LANGS]) { const made = lang === "en" ? null : T.build(lang).out; for (const page of PAGES()) views(made ? made[page] : file(page), lang).forEach((v, i) => { out.push({ page, lang, v, first: !i }); if (v.parts?.length && pictureOf(v) !== v) out.push({ page, lang, v: pictureOf(v), pic: true }); }); out.push(friend(lang)); } return out; // pic: only a picture
}
const files = (dir, at) => fs.existsSync(path.join(G, dir)) ? fs.readdirSync(path.join(G, dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`, at) : [`${dir}/${e.name}`]) : [], made = () => { try { return JSON.parse(file("learn/preview/made.json")); } catch { return {}; } };
const save = o => fs.writeFileSync(path.join(G, "learn/preview/made.json"), JSON.stringify(o, Object.keys(o).sort(), 0).replace(/,"/g, ',\n"') + "\n");
const goPages = all => Object.fromEntries(all.filter(a => !a.first && !a.pic).map(a => [go(a.page, a.v, a.lang), goPage(a.page, a.v, a.lang)]));
function size(f) { // width, height and bytes of a JPG
  const b = fs.readFileSync(path.join(G, f)); let i = 2; while (i < b.length && !(b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3)) i += 2 + b.readUInt16BE(i + 2); return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5), b.length];
}
function check() {
  const bad = [], all = list(), old = made(), pics = new Set(), pages = goPages(all), run = "run node learn/tools/previews.js";
  for (const { page, lang, v } of all) {
    const p = picture(page, v, lang); pics.add(p); if (!fs.existsSync(path.join(G, p))) { bad.push(`${p}: missing, ${run}`); continue; } if (old[p] !== of(v, lang)) bad.push(`${p}: title or number has changed, ${run}`);
    const [w, h, n] = size(p); if (w !== 1200 || h !== 630 || n > 120000) bad.push(`${p}: ${w} x ${h}, ${n >> 10} KB`); if (v.title.length > 36 || v.text.length > 120 || /[{}]/.test(v.title + v.text)) bad.push(`${lang}/${page} ${v.id}: title over 36 or text over 120 letters`);
    for (const s of v.parts || []) if (s.title.length > 48 || s.text.length > 125 || /[{}]/.test(s.title + s.text)) bad.push(`${lang}/${page} ${v.id} ${s.id}: title over 48 or text over 125 letters`);
  }
  for (const page of PAGES()) { const h = file(page); if (put(h, page, "en") !== h) bad.push(`${page}: tags out of date, ${run}`); }
  for (const f in pages) if (!fs.existsSync(path.join(G, f)) || file(f) !== pages[f]) bad.push(`${f}: missing or out of date, ${run}`);
  const own = english(); for (const f in own) if (!fs.existsSync(path.join(G, f)) || file(f) !== own[f]) bad.push(`${f}: missing or out of date, run node learn/tools/translate.js`); for (const f of written()) if (!own[f]) bad.push(`${f}: nothing makes this file`);
  for (const f of files("go")) if (!pages[f]) bad.push(`${f}: nothing makes this file`); for (const f of files("learn/preview")) if (!pics.has(f) && f !== "learn/preview/made.json" && !POINTS.test(f)) bad.push(`${f}: nothing makes this file`); return bad;
}

/* ---- pictures ---- */
const PICK = { // pictures of a view, else some of every group. A word is written instead of a picture
  "prefectures-japan-kanji": [{ text: "東京" }, { text: "大阪" }, { text: "京都" }, { text: "広島" }, { text: "青森" }, { text: "福岡" }],
};
const FRAMED = /^highway-signs|kanji$/; // pictures that need a white ground
const SOFT = /provinces-canada/; // maps whose shapes end in a straight line in the north: they fade out there
const LAND = { "cities-world-top": "FR", "cities-world-next": "ES", "cities-world-more": "US" }; // one map for many countries: which one the picture shows
const VIEW = { "phone-codes-japan": [330, 12, 977, 860], "prefectures-japan": [330, 12, 977, 860], "road-numbers-britain": [90, 200, 422, 781], "highways-norway": [30, 640, 760, 1477] }; // a part of the map, where far islands make the rest small
async function draw(todo) {
  const TESTS = path.join(G, "../tests"), { pathToFileURL } = require("url"), at = f => pathToFileURL(path.join(G, f)).href, b = await require(path.join(TESTS, "node_modules/puppeteer-core")).launch(require(path.join(TESTS, "browser.js"))), old = made(), icon = file("learn/logo/logo.svg");
  const work = [...todo]; async function one() { // four at a time
  const sheet = await b.newPage(); await sheet.setViewport({ width: 1200, height: 630 }); await sheet.goto(at("learn/tools/previews.html")); sheet.on("console", m => console.log(m.text()));
  for (let t; t = work.shift();) {
    const { page, lang, v } = t;
    const p = await b.newPage(); await p.setViewport({ width: 1200, height: 800 }); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]); let o;
    await p.evaluateOnNewDocument(l => { try { localStorage.clear(); localStorage.setItem("learn.lang", l); localStorage.setItem("learn.tip", "1"); for (const id of ["world", "wlines"]) localStorage.setItem(id + ".opt", '{"sv":false}'); } catch {} }, lang);
    if (v.id && !v.lands && !v.faces) { await p.goto(`${at((lang === "en" ? "" : lang + "/") + page)}?mode=${v.id}&view=code${LAND[`${nameOf(page)}-${v.id}`] ? "&set=" + LAND[`${nameOf(page)}-${v.id}`] : ""}`, { waitUntil: "load" }); o = await p.evaluate(read, PICK[`${nameOf(page)}-${v.id}`] || null); }
    else { await p.goto(at("learnable-overview.html")); o = { map: await p.evaluate(lands => { const A = LEARN_ATLAS, H = [200, 268, 322, 28, 46, 140, 92, 12, 228]; return { view: A.fit, items: Object.entries(A.items).map(([k, [d]], i) => ({ d, fill: (lands ? lands.includes(k) : LEARN_CATALOG.maps.some(m => m.iso === k)) ? `hsl(${H[i % H.length]} 74% 60%)` : "#ffffff24" })) }; }, v.lands) }; if (v.faces) o.pics = await p.evaluate(l => l.map(id => "data:image/svg+xml," + encodeURIComponent(AVATARS.svg(id, 400))), v.faces); }
    if (SOFT.test(page)) o.map.soft = true; if (VIEW[nameOf(page)]) o.map.view = VIEW[nameOf(page)]; await p.close(); await sheet.evaluate(o => draw(o), { ...o, title: v.title, n: v.n, unit: v.unit, site: LANG[lang].site, look: FRAMED.test(`${nameOf(page)}-${v.id}`) ? "" : "free", icon });
    const to = picture(page, v, lang), f = path.join(G, to); fs.mkdirSync(path.dirname(f), { recursive: true }); let jpg; for (const quality of [88, 82, 76, 70, 62, 54]) { jpg = await sheet.screenshot({ type: "jpeg", quality }); if (jpg.length < 110000) break; }
    fs.writeFileSync(f, jpg); old[to] = of(v, lang); console.log(`${to} ${jpg.length >> 10} KB`); }
  }
  try { await Promise.all([one(), one(), one(), one()]); } finally { save(old); await b.close(); }
}
/* runs in the page of the quiz: its shapes, colors, codes and pictures */
function read(pick) {
  const num = (k, t) => t && String(t).length < 5 ? String(t) : "";
  if (typeof REG !== "undefined") return { map: { view: D.fit, items: Object.keys(REG[mode]).map(k => ({ d: REG[mode][k].d, fill: tint(k), l: REG[mode][k].l[0], t: k })) }, codes: true }; // map-quiz.js
  if (window.LEARN_LAND) return { map: { view: D.fit, land: B.land, borders: B.borders, items: [{ d: B.own, fill: "hsl(228 52% 56%)" }, ...Object.values(I).filter(v => v.g === D.land).map(v => ({ dot: v.l[0], name: v.n }))] } }; // the biggest cities
  const own = L.ask === "number" || L.show === "abbr" && L.ask === "name" || mode === "kanji", keys = KS.filter(k => !(I[k].on && !I[k].of) && (I[k].d || I[k].line)), items = keys.map(k => ({ d: roads ? "" : I[k].d, line: roads ? I[k].line : "", fill: tint(k), l: I[k].l?.[0], t: own ? num(k, L.ask === "number" ? codeOf(k) : mode === "kanji" ? I[k].n : I[k].a) : "", dot: mode === "capital" && I[k].city ? I[k].city.slice(1, 3) : undefined, ...(isShield() ? { shield: shieldIcon(L.shield, digits(k), 50), at: spots(k).slice(0, 12) } : {}) }));
  const map = { view: D.layers[mode].fit || D.fit, land: B.land || window.LEARN_GEO?.land, borders: B.borders, lines: B.lines, items }; if (pick) return { map, pics: pick }; if (L.ask !== "image") return { map, codes: L.ask === "number" };
  const drawn = k => { const u = I[k].draw ? [I[k].draw] : L.icons && I[k].pics || [I[k].img]; return u.find(x => x && !/\.(jpg|webp)$/.test(x)); }, seen = new Set(), all = Object.keys(I).filter(k => !I[k].skip && drawn(k) && !seen.has(drawn(k)) && seen.add(drawn(k))), by = {}; for (const k of all) (by[I[k].g] ||= []).push(k); // no photos: there is no room for their author and license
  const some = []; for (let i = 0; some.length < Math.min(6, all.length); i++) for (const g in by) if (by[g][i] && some.length < 6) some.push(by[g][i]);
  return { map, pics: some.map(k => new URL(src(drawn(k)), location.href).href) };
}

async function main([what, view]) {
  if (what === "check") { const bad = check(); console.log(bad.join("\n") || "link previews: up to date"); process.exitCode = bad.length ? 1 : 0; return; }
  const old = made(), all = list(), todo = all.filter(a => what === "all" || (what ? nameOf(a.page) === nameOf(what) && (!view || a.v.id === view) : old[picture(a.page, a.v, a.lang)] !== of(a.v, a.lang) || !fs.existsSync(path.join(G, picture(a.page, a.v, a.lang)))));
  if (what && !todo.length) throw Error("no such page or view: " + [what, view].join(" ")); const german = quiet => require("child_process").spawnSync(process.execPath, [path.join(__dirname, "translate.js")], { stdio: quiet ? "ignore" : "inherit" }); if (todo.length) { german(true); await draw(todo); } // the pictures are taken of the built pages
  const pics = new Set(all.map(a => picture(a.page, a.v, a.lang))), now = made(); for (const f of files("learn/preview")) if (!pics.has(f) && !/made\.json$/.test(f) && !POINTS.test(f)) fs.rmSync(path.join(G, f)); for (const k in now) if (!pics.has(k)) delete now[k];
  save(now);
  for (const page of PAGES()) { const h = file(page), n = put(h, page, "en"); if (n !== h) fs.writeFileSync(path.join(G, page), n); }
  const pages = goPages(all); for (const f of files("go")) if (!pages[f]) fs.rmSync(path.join(G, f)); for (const f in pages) { const p = path.join(G, f); fs.mkdirSync(path.dirname(p), { recursive: true }); if (!fs.existsSync(p) || file(f) !== pages[f]) fs.writeFileSync(p, pages[f]); }
  console.log(`${todo.length} pictures made, ${all.length} in all, ${Object.keys(pages).length} pages in go/`); german();
}
module.exports = { put, bare, viewPages, saveViews, check, views, list, picture, go };
if (require.main === module) main(process.argv.slice(2)).catch(e => { console.error(e); process.exit(1); });
