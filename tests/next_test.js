// The way on (seatNext in learn/related.js): everything here is learned, so a button leads to the same country, the category, the continent, or to what has faded. Else no button
// node next_test.js <puppeteer> <base url> <outdir>
const [, , lib, base, out] = process.argv, pp = require(lib), z = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) bad++; };
const fs = require("fs"), vm = require("vm"), path = require("path"), L = path.join(__dirname, "..", "geoguessr", "learn"), W = {}; W.window = W; vm.createContext(W); const run = f => vm.runInContext(fs.readFileSync(path.join(L, f), "utf8"), W); run("catalog.js"); run("use.js"); const MAPS = W.LEARN_CATALOG.maps;
const full = (m, only) => { run(`index/${m.key}.js`); const I = W.LEARN_INDEX[m.key], o = {}; for (const v of m.modes) if (!only || only === String(v.id)) for (const k of m.quiz ? I.items[v.same || v.id].map(x => `${v.id}/${x[0]}`) : I.codes.map(c => c[0].slice(0, v.id))) o[k] = 5; return o; };
const map = k => MAPS.find(m => m.key === k), day = n => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + n; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const open = async (f, w, done, sets = {}, only) => {
    const p = await (await br.createBrowserContext()).newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); await p.setViewport({ width: w, height: w < 900 ? 844 : 768, isMobile: w < 900, hasTouch: w < 900 }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    const s = { "learn.lang": f.startsWith("de/") ? "de" : "en", "learn.tip": "1", "learn.sets": JSON.stringify(sets), ...Object.fromEntries(done.map(m => [m.store + ".levels", JSON.stringify(full(m, only))])) };
    await p.evaluateOnNewDocument(s => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); }, s); await p.goto(base + f); await z(500); return p;
  };
  const look = p => p.evaluate(() => { const a = document.querySelector("#nextq"), g = document.querySelector("#go").getBoundingClientRect(), r = a?.getBoundingClientRect(); return a && { why: a.querySelector("small").textContent, name: a.querySelector("b").textContent, href: a.getAttribute("href"), below: r.top >= g.bottom, less: r.height < g.height + 12 /* a long name takes two lines */, fits: a.scrollWidth <= a.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth }; });
  const is = async (n, f, w, done, want, sets, only) => { const p = await open(f, w, done, sets, only), a = await look(p); ok(want ? a && want.every((x, i) => x.test([a.why, a.name, a.href][i])) && a.below && a.less && a.fits : a === null, `${n}: ${JSON.stringify(a)}`); ok(!p.er.length, `${n}: no errors ${p.er}`); return p; };
  const ie = map("ireland-roads"), IE = "learnable-road-numbers-ireland.html", roads = MAPS.filter(m => m.cat === "highways"), europe = MAPS.filter(m => m.place === "Europe"), due = m => ({ [`${m.store}/x`]: { store: m.store, mode: m.modes[0].id, set: "all", type: "find", p: Date.now() - 9e8, np: 1, due: day(-1) } });
  const jobs = [
    () => is("nothing learned", IE, 1366, [], null),
    () => is("category, the most useful", IE, 1366, [ie], [/^More: Road codes$/, /^Belgium$/, /road-numbers-belgium\.html\?mode=1$/]),
    () => is("category, equally useful: the nearest country", IE, 1366, [ie, ...roads.filter(m => W.LEARN_USE[m.key][m.modes[0].id][0] === 3)], [/^More: Road codes$/, /^United Kingdom$/, /road-numbers-britain\.html\?mode=1$/]),
    () => is("category, German, phone", "de/" + IE, 390, [ie], [/^Mehr: Straßenkürzel$/, /^Belgien$/, /road-numbers-belgium/]),
    () => is("same country first", "learnable-states-germany.html", 1366, [map("germany-states")], [/^More about Germany$/, /./, /germany/]),
    () => is("another view here is open", "learnable-provinces-spain.html?mode=region", 1366, [map("spain-provinces")], null, {}, "region"),
    () => is("same country, half of a map", "learnable-provinces-spain.html", 390, [map("spain-provinces"), map("spain-phone")], [/^More about Spain$/, /^Road letters$/, /road-letters-spain/]),
    () => is("continent", IE, 1366, roads, [/^More in Europe$/, /^United Kingdom|^\w+: /, /mode=/]),
    () => is("continent, German, phone", "de/" + IE, 390, roads, [/^Weiter in Europa$/, /: /, /mode=/]),
    () => is("all learned, one has faded", IE, 1366, [...new Set([...roads, ...europe])], [/^Still perfect\?$/, /^Poland: /, /set=all.*&quiz$/], due(map("poland-roads"))),
    () => is("all learned, nothing faded", IE, 1366, [...new Set([...roads, ...europe])], null),
    () => is("faded somewhere else does not count", IE, 1366, [...new Set([...roads, ...europe])], null, due(map("japan-phone"))),
    () => is("phone codes, first page of all", "learnable-phone-codes-argentina.html", 390, [map("argentina-phone")], [/^More: Phone codes$/, /^Uruguay$/, /phone-codes-uruguay/] /* as useful as Brazil, and nearer */),
    () => is("the world", "learnable-bollards-world.html", 1366, [map("world-bollards")], [/^More about the world$/, /./, /mode=/]),
    async () => { const p = await is("a click", IE, 1366, [ie], [/./, /./, /./]); await p.click("#nextq"); await z(1200); ok(/road-numbers-belgium/.test(p.url()) && await p.evaluate(() => !document.querySelector("#nextq") && LEARN.key === "belgium-roads"), "a click opens it: " + p.url().split("/").pop()); await p.screenshot({ path: `${out}/next_there.png` }); },
    async () => { for (const [w, l] of [[1366, "de/"], [390, "de/"], [320, ""]]) { const p = await open(l + IE, w, [ie]); await p.screenshot({ path: `${out}/next_${w}.png` }); await p.evaluate(() => { document.querySelector("#about").open = true; document.querySelector("#about").scrollIntoView(); }); await z(200); await p.screenshot({ path: `${out}/next_about_${w}.png` }); const g = await p.$eval("#about .guide", e => [e.href, e.offsetWidth > 0]); ok(/plonkit\.net/.test(g[0]) && g[1] && await p.$$eval("#do .guide", l => !l.length), `${w}: Plonk It only under "About this map"`); await p.browserContext().close(); } },
  ];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await j(); } catch (e) { ok(false, String(e.stack).slice(0, 300)); } } })); await br.close(); console.log(bad ? bad + " FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
})();
