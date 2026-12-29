// Names of places like on the map of GeoGuessr (PlaceNames in learn/towns.js, localStorage "learn.places" = "game"): English, below it the name in the letters of the country.
// node places_names_test.js <puppeteer> <base url> <outdir> <part>     parts: names, layout, pages
const [, , lib, from, out, part = "names,layout,pages"] = process.argv, pp = require(lib), fs = require("fs"), path = require("path"), z = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; }, has = p => part.split(",").includes(p);

/* runs in the page: what is wrong with the names on the map. Each line of a name is measured for itself, without the empty room above and below its letters */
const audit = () => {
  const M = map.getBoundingClientRect(), seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && +getComputedStyle(e).opacity > 0, o = [];
  const rect = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
  const T = [...map.querySelectorAll("text.town,text.lab,text.b-city,text.b-big")].filter(seen).map(e => { const f = parseFloat(getComputedStyle(e).fontSize) * e.getScreenCTM().a, two = !!e.querySelector("tspan"); return {t:[...e.childNodes].map(n => n.textContent).join(" / "), town:e.matches(".town"), two, f, b:(two ? [...e.childNodes].map(rect) : [e.getBoundingClientRect()]).map(r => { const y = (r.top + r.bottom) / 2; return [r.left, y - f * .42, r.right, y + f * .42]; })}; });
  const D = [...map.querySelectorAll("circle.dot")].filter(seen).map(e => { const r = e.getBoundingClientRect(); return [r.left + .5, r.top + .5, r.right - .5, r.bottom - .5]; }), hit = (a, b, g) => a[0] < b[2] - g && b[0] < a[2] - g && a[1] < b[3] - g && b[1] < a[3] - g;
  for (const [i, a] of T.entries()) { if (!a.b.some(q => q[2] > M.left && q[0] < M.right && q[3] > M.top && q[1] < M.bottom)) continue;
    if (a.town && a.b.some(q => q[0] < M.left - 1 || q[2] > M.right + 1 || q[1] < M.top - 1 || q[3] > M.bottom + 1)) o.push("cut off: " + a.t);
    for (const b of T.slice(i + 1)) if ((a.two || b.two || a.town && b.town) && a.b.some(p => b.b.some(q => hit(p, q, 1)))) o.push(`${a.t} on ${b.t}`);
    if (a.two && D.some(d => a.b.some(p => hit(p, d, 1.5)))) o.push(`${a.t} on a dot`);
    if (a.two && Math.min(...D.map(d => Math.hypot(Math.max(d[0] - a.b[0][2], a.b[0][0] - d[2], 0), Math.max(d[1] - a.b[1][3], a.b[0][1] - d[3], 0)))) > 14) o.push(`${a.t}: far from its dot`);
    if (a.two && a.b[1][1] < a.b[0][3] - 2) o.push(`${a.t}: its lines touch`); }
  return {bad:o, towns:T.filter(t => t.town).length, two:T.filter(t => t.two).length};
};
const names = p => p.evaluate(() => [...map.querySelectorAll("text")].filter(e => e.getClientRects().length).map(e => [...e.childNodes].map(n => n.textContent).join("/")));

(async () => {
  const base = await require("./serve.js")(from), br = await pp.launch(require("./browser.js"));
  async function open(page, {on = true, de = false, w = 1366, h = w < 500 ? 844 : 768, dark = false, road, at = 0} = {}) {
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.labels = []; p.done = () => ctx.close();
    p.on("pageerror", e => p.errs.push(e.message)); p.on("requestfailed", r => !/127\.0\.0\.1:9\//.test(r.url()) && p.errs.push("failed " + r.url())); p.on("response", r => r.status() >= 400 && p.errs.push(r.status() + " " + r.url())); p.on("request", r => { const m = /learn\/labels\/([\w-]+)\.js/.exec(r.url()); if (m) p.labels.push(m[1]); });
    await p.setViewport({width:w, height:h, isMobile:w < 500, hasTouch:w < 500}); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}, {name:"prefers-color-scheme", value:dark ? "dark" : "light"}]);
    await p.evaluateOnNewDocument((on, l, road) => { window.SYNC_API = "http://127.0.0.1:9"; try { if (sessionStorage.at) return; sessionStorage.at = 1; localStorage["learn.lang"] = l; localStorage["learn.tip"] = "1"; if (on) localStorage["learn.places"] = "game"; } catch {} }, on, de ? "de" : "en");
    if (at) await p.evaluateOnNewDocument(at => { const Real = Date, off = at - Real.now(); window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + off); } static now() { return Real.now() + off; } }; }, at);
    await p.goto(base + (de ? "de/" : "") + page); await z(500); if (road) { await p.evaluate(() => setRoad(true)); await z(500); } return p;
  }
  const zoom = (p, f, x = .5, y = .5) => p.evaluate((f, x, y) => { const r = map.getBoundingClientRect(); zoomAt(f, x * r.width, y * r.height); }, f, x, y).then(() => z(600));
  const turn = (p, on) => p.evaluate(on => { if (on) localStorage["learn.places"] = "game"; else localStorage.removeItem("learn.places"); dispatchEvent(new CustomEvent("places")); }, on).then(() => z(700));

  if (has("names")) {
    // what is written, the same on the German pages
    for (const [page, o, want, not] of [
      ["phone-codes-russia.html", {road:true}, ["Novosibirsk/Новосибирск", "Khabarovsk/Хабаровск"], []],
      ["phone-codes-japan.html", {road:true}, ["Yokohama/横浜", "Sapporo/札幌", "South Korea"], []],
      ["road-numbers-thailand.html", {road:true}, ["Bangkok/กรุงเทพมหานคร", "Chiang Mai/เชียงใหม่", "Cambodia"], ["Kambodscha"]],
      ["phone-codes-germany.html", {road:true}, ["Cologne", "Nuremberg", "Austria", "Netherlands"], ["Köln", "Nürnberg", "Österreich"]],
      ["phone-codes-italy.html", {road:true}, ["Naples", "Switzerland"], ["Neapel", "Schweiz", "Napoli"]],
      ["cantons-switzerland.html", {road:true}, ["Lucerne", "Zürich"], ["Luzern"]],
      ["phone-codes-spain.html", {road:true}, ["Seville"], ["Sevilla"]],
      ["phone-codes-vietnam.html", {}, ["Da Nang", "Hai Phong"], ["Đà Nẵng", "Hải Phòng"]],
      ["states-austria.html", {road:true}, ["Germany", "Czechia"], ["Deutschland", "Tschechien"]]]) for (const de of [false, true]) {
      const p = await open(page, {...o, de}), n = await names(p), miss = want.filter(t => !n.includes(t)), left = not.filter(t => n.includes(t)); ok(!miss.length && !left.length && !p.errs.length, `${de ? "de " : ""}${page}: ${want.slice(0, 2).join(", ")}${miss.length ? ` missing: ${miss} in ${n.slice(0, 40)}` : ""}${left.length ? ` still there: ${left}` : ""} ${p.errs}`); await p.done(); }

    // each name by itself: two places of one name, every spelling, what is learned keeps the name of the page
    { const p = await open("world.html", {de:true}), r = await p.evaluate(() => ({moscow:PlaceNames.of("Moskau"), own:PlaceNames.of("Moskau", undefined, true), land:PlaceNames.en("Kasachstan"), all:PlaceNames.all("Moskau"), salem:PlaceNames.of("Salem", 1782.3), oregon:PlaceNames.of("Salem", 705.7)}));
      ok(r.moscow.join() === "Moscow,Москва" && r.own.join() === "Moskau,Москва" && r.land === "Kazakhstan" && ["Moskau", "Moscow", "Москва"].every(t => r.all.includes(t)), `Moskau: ${JSON.stringify(r)}`); ok(r.salem[1] && !r.oregon[1], "Salem in India has a second line, Salem in Oregon none"); await p.done(); }

    // on and off without a reload: at once, the map stays where it is, the names are loaded only when they are wanted
    for (const page of ["phone-codes-russia.html", "phone-codes-vietnam.html", "world-capital.html"]) for (const w of [1366, 390]) { const p = await open(page, {on:false, de:true, w}); if (/russia/.test(page)) await p.evaluate(() => setRoad(true)); await zoom(p, 2, .4, .5);
      const state = () => p.evaluate(() => ({map:[...map.querySelectorAll("text,circle,path")].filter(e => e.getClientRects().length).map(e => e.outerHTML.replace(/ class="[^"]*"/, "") + (e.closest("[transform]")?.getAttribute("transform") || "")).sort().join("\n") /* what is seen, in any order */, v:[V.x, V.y, V.s].join(), text:(() => { const w = document.createTreeWalker(document.body, 4), o = []; while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e.closest("svg,script,style") && e.checkVisibility()) o.push(w.currentNode.data); } return o.join("|"); })()})), a = await state(), no = !p.labels.length; await turn(p, true); const b = await state(), two = await names(p); await turn(p, false); const c = await state();
      ok(no && !/tspan|data-n/.test(a.map) && b.map !== a.map && b.v === a.v && c.map === a.map && c.v === a.v && b.text === a.text, `${page} ${w}: on and off redraws the same map, all other texts stay${no ? "" : " LOADED " + p.labels}${b.v === a.v ? "" : " MOVED"}${b.map !== a.map ? "" : " NOT REDRAWN"}${c.map === a.map ? "" : " NOT AS BEFORE"}${b.text === a.text ? "" : " OTHER TEXTS"}`);
      ok(/vietnam/.test(page) ? !p.labels.length && two.includes("Da Nang") : p.labels.length === 1 && two.some(t => t.includes("/")), `${page} ${w}: names loaded once, if there are any: ${p.labels}`); await p.done(); }

    // the quiz gives nothing away, in no spelling
    for (const [page, own, other] of [["provinces-vietnam.html", "Hà Nội", ["Hanoi"]], ["districts-germany.html", "München", ["Munich"]], ["prefectures-japan-prefecture.html", "Nagano", ["Nagano", "長野"]]]) for (const de of [false, true]) { const p = await open(page + "?start", {de, road:true});
      const r = await p.evaluate(own => ({live:!!live(), hides:tells(own), town:CITIES.some(c => c[0] === own)}), own), n = []; for (const [x, y] of [[.5, .5], [.4, .3], [.5, .7]]) { n.push(...await names(p)); await zoom(p, 1.7, x, y); } n.push(...await names(p)); const bad = n.filter(t => [own, ...other].some(o => t.split("/").includes(o)));
      ok(r.live && r.hides && r.town && !bad.length, `${de ? "de " : ""}${page}: ${own} is an answer, so ${other} is not on the map ${bad} ${JSON.stringify(r)}`); await p.done(); }

    // the quiz of the day loads the maps of the countries itself: its neighbors in English, too, and none on the country
    { const dir = path.join(__dirname, "../geoguessr/learn/daily"), found = {}; for (const f of fs.readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d\.js$/.test(f)).sort()) { const w = {}; Function("window", fs.readFileSync(path.join(dir, f), "utf8"))(w); for (const d in w.LEARN_DAILY) w.LEARN_DAILY[d].q.forEach((q, i) => { const k = /^(germany|italy)-/.exec(q.view || "")?.[1]; if (k) found[k] ||= [+d * 864e5 + 36e6, i]; }); }
      const LAND = {germany:[["France", "Poland", "Czechia"], ["Frankreich", "Polen", "Tschechien"]], italy:[["Switzerland", "Croatia"], ["Schweiz", "Kroatien"]]};
      for (const k in LAND) for (const de of [false, true]) for (const on of [true, false]) { if (!found[k]) { ok(false, `no question inside ${k} in learn/daily`); continue; } const [at, i] = found[k], p = await open("learnable-daily.html?start", {de, on, at, w:390}); for (let n = 0; n <= i; n++) { await p.waitForFunction(() => Q && !Q.hold, {timeout:20000}); if (n < i) { await p.evaluate(() => answer(Q.right[0])); await z(1500); } } await z(700);
        const r = await p.evaluate(() => { const g = document.createElement("canvas").getContext("2d"), own = Object.values(I).filter(v => v.d).map(v => new Path2D(v.d)), m = view.getScreenCTM().inverse(); return own.length < 5 ? [["no areas", true]] : [...map.querySelectorAll("text.far")].filter(e => e.getClientRects().length).map(e => { const b = e.getBoundingClientRect(); return [e.textContent, [.02, .5, .98].some(f => { const q = new DOMPoint(b.left + b.width * f, b.top + b.height / 2).matrixTransform(m); return own.some(o => g.isPointInPath(o, q.x, q.y, "evenodd")); })]; }); }), names = r.map(t => t[0]), want = LAND[k][de && !on ? 1 : 0], not = LAND[k][de && !on ? 0 : 1];
        ok(want.some(t => names.includes(t)) && !not.some(t => names.includes(t)) && !r.some(t => t[1]) && !p.errs.length, `${de ? "de " : ""}quiz of the day, ${k}, ${on ? "on" : "off"}: ${JSON.stringify(r)} ${p.errs}`); await p.done(); } }

    // pointing at a town still finds what the page knows about it
    { const p = await open("phone-codes-russia.html", {de:true, road:true}), r = await p.evaluate(() => { const e = [...map.querySelectorAll("text.town")].find(e => e.getClientRects().length && e.dataset.n && e.dataset.n !== e.firstChild.textContent); if (!e) return null; const b = e.getBoundingClientRect(); return {n:e.dataset.n, t:e.firstChild.textContent, x:(b.left + b.right) / 2, y:(b.top + b.bottom) / 2}; });
      ok(!!r, "a town with another name in German: " + JSON.stringify(r)); if (r) { await p.mouse.move(r.x - 30, r.y - 30); await p.mouse.move(r.x, r.y, {steps:4}); await z(900); const t = await p.evaluate(() => [...document.querySelectorAll("#bubble,#tip,#ctip,[role=tooltip]")].map(e => e.textContent).join(" ")); ok(t.includes(r.n) && !t.includes(r.n + r.t), `pointed at ${r.t}: the page speaks of ${r.n} ("${t.slice(0, 80)}")`); } await p.done(); }
  }

  if (has("layout")) {
    { const p = await open("phone-codes-russia.html", {road:true}), was = await p.evaluate(audit); await p.evaluate(() => { const [a, b] = [...map.querySelectorAll("text.town")].filter(e => e.querySelector("tspan") && e.getClientRects().length); b.parentNode.setAttribute("transform", a.parentNode.getAttribute("transform")); }); const now = await p.evaluate(audit); ok(!was.bad.length && now.bad.length, `an overlap made on purpose is found: ${now.bad[0]}`); await p.done(); }
    const PAGES = {"phone-codes-russia":2, "phone-codes-russia-3":2, "phone-codes-japan-3":2, "prefectures-japan":2, "phone-codes-thailand":2, "road-numbers-thailand":2, world:2, "phone-codes-germany":1, "states-austria":1, "phone-codes-italy":1, "phone-codes-spain":1, "phone-codes-vietnam":1, "phone-codes-vietnam-3":1}, todo = Object.keys(PAGES).flatMap(k => [[k, 1366, false, false], [k, 390, true, true], [k, 390, false, false], [k, 1366, true, true]]), bad = [], n = {}; let views = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { for (let j; j = todo.shift();) { const [k, w, de, dark] = j; for (const q of ["", "?start"]) { const p = await open(k + ".html" + q, {w, de, dark}); for (const road of [false, true]) { if (road) { await p.evaluate(() => setRoad(true)); await z(500); }
      for (const [f, x, y] of [[1], [2.2, .35, .5], [2.2, .6, .4], [2.5, .5, .6]]) { if (f > 1) await zoom(p, f, x, y); const r = await p.evaluate(audit); views++; n[k] = (n[k] || 0) + r.two; if (r.bad.length) bad.push(`${k} ${w}${de ? " de" : ""}${q}${road ? " road" : ""} x${f}: ${r.bad.slice(0, 3).join("; ")}`); } await p.evaluate(() => { document.querySelector("#zoom button:last-child")?.click(); }); await z(400); }
      if (p.errs.length) bad.push(`${k} ${w}: ${p.errs.slice(0, 2)}`); await p.done(); } } }));
    ok(!bad.length, `${views} views: no name on another one or on a dot, none cut off, both lines beside the dot${bad.length ? "\n     " + bad.slice(0, 20).join("\n     ") : ""}`); const none = Object.keys(PAGES).filter(k => PAGES[k] === 2 && !n[k]); ok(!none.length, `two lines where people write with other letters ${none}`);
  }

  if (has("pages")) { // every map with the setting on: nothing is asked for that is not there
    const dir = path.join(__dirname, "../geoguessr"), todo = fs.readdirSync(dir).filter(f => /^learnable-.*\.html$/.test(f)).flatMap(f => [[f, false], [f, true]]), n = todo.length, bad = [], files = new Set();
    await Promise.all([0, 1, 2, 3].map(async () => { for (let j; j = todo.shift();) { const p = await open(j[0], {de:j[1]}); if (p.errs.length || p.labels.length > 1) bad.push(`${j[1] ? "de " : ""}${j[0]}: ${p.errs.slice(0, 2)} ${p.labels}`); p.labels.forEach(l => files.add(l)); await p.done(); } }));
    ok(n > 100 && !bad.length, `${n} pages open without a failed request ${bad.slice(0, 9).join("\n     ")}`); const all = fs.readdirSync(path.join(dir, "learn/labels")).map(f => f.replace(".js", "")); ok(all.every(f => files.has(f)), `every file with names is used: ${[...files]}`);
    const wrong = []; for (const f of all) for (const l of fs.readFileSync(path.join(dir, "learn/labels", f + ".js"), "utf8").replace(/^[^`]*`|`;\s*$/g, "").split("\n")) { const [k, en, lo] = l.split("|"); if (!k || l.split("|").length > 3 || /[A-Za-z]/.test(lo || "") || /^(городской округ|посёлок|аэродром|станция|จังหวัด|อำเภอ|ตำบล|เทศบาล|องค์การ)\s*./i.test(lo || "") || f === "japan-prefectures" && /[ōūŌŪ]/.test(en)) wrong.push(`${f}: ${l}`); }
    ok(!wrong.length, `the lines of these files are names of towns ${wrong.slice(0, 9).join("\n     ")}`);
  }
  await br.close(); console.log(fails ? `${fails} FAILED` : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
