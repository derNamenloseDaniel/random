// The biggest cities: one page for many countries. Every country opens with its own map, the choice of the country, links, points and the road map.
// node cities_test.js <puppeteer> <base url ending in /geoguessr/> <outdir>
const pp = require(process.argv[2]), from = process.argv[3], out = process.argv[4], PAGE = "learnable-cities-world.html", fs = require("fs"), path = require("path");
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const base = await require("./serve.js")(from) /* over http: from a file the test browser sometimes comes to the next page with an empty localStorage */, br = await pp.launch(require("./browser.js"));
  async function open(q, o = {}) {
    const ctx = o.ctx || await br.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.asked = []; p.ctx = ctx; await require("./keep.js")(p);
    p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => m.type() === "error" && p.errs.push(m.text())); p.on("requestfailed", r => p.errs.push("failed " + r.url())); p.on("request", r => { const m = /learn\/lands\/(\w+)\.js/.exec(r.url()); if (m) p.asked.push(m[1]); });
    await p.setViewport({width:o.w || 1366, height:o.h || 768, isMobile:!!o.w, hasTouch:!!o.w}); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]); await p.evaluateOnNewDocument(l => { try { localStorage.setItem("learn.lang", l); } catch {} }, o.de ? "de" : "en"); await p.goto(base + (o.de ? "de/" : "") + PAGE + q); return p;
  }
  const lands = await (async () => { const p = await open(""), l = await p.evaluate(() => ({all:Object.keys(LEARN_DATA.lands), list:C.lands.flatMap(x => x[1].map(y => y[0])), cat:LEARN_CATALOG.maps.find(m => m.key === C.key).lands.split(" "), asked:0})); ok(l.all.length > 80 && [...l.all].sort().join() === [...l.list].sort().join() && [...l.all].sort().join() === [...l.cat].sort().join(), `${l.all.length} countries, the same in the data, on the page and in the catalog`); ok(p.asked.length === 1, "only one map is loaded: " + p.asked); await p.ctx.close(); return l.all; })();

  // every country, on a desktop and on a phone
  const bad = [], ctx = await br.createBrowserContext(), todo = lands.flatMap(c => [[c], [c, 390, 760]]);
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let j; j = todo.shift();) {
      const [c, w, h] = j, p = await open("?set=" + c, {ctx, w, h}); if (p.errs.length || p.asked.join() !== c) bad.push(`${c}: ${p.errs.slice(0, 2)} loaded ${p.asked}`);
      const e = await p.evaluate(c => {
        const o = [], own = document.createElementNS("http://www.w3.org/2000/svg", "path"); own.setAttribute("d", LEARN_DATA.base.own); own.setAttribute("fill-rule", "evenodd"); own.style.strokeWidth = 24 /* the outline is simplified */; view.append(own); const [x0, y0, x1, y1] = LEARN_DATA.fit;
        if (LEARN_DATA.land !== c || C.layers.some(l => !Object.keys(LEARN_DATA.layers[l.id].items).length)) o.push("empty level");
        let r = 0; for (const l of C.layers) for (const v of Object.values(LEARN_DATA.layers[l.id].items)) { const [x, y] = v.l[0], q = new DOMPoint(x, y); if (v.r !== ++r || v.g !== c) o.push("order " + v.n); if (x < x0 || x > x1 || y < y0 || y > y1) o.push("outside of the map: " + v.n); else if (!own.isPointInFill(q) && !own.isPointInStroke(q)) o.push("not in the country: " + v.n); } own.remove();
        const m = map.getBoundingClientRect(), t = [...map.querySelectorAll("text.town")].filter(e => e.getClientRects().length).map(e => [e.textContent, e.getBoundingClientRect()]); if (t.length < 3) o.push("names: " + t.length);
        for (const [i, [n, a]] of t.entries()) { if (a.left < m.left || a.right > m.right + 1 || a.top < m.top || a.bottom > m.bottom) o.push("name leaves the map: " + n); for (const [k, b] of t.slice(i + 1)) if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3) o.push(`${n} on ${k}`); }
        if (document.documentElement.scrollWidth > innerWidth) o.push("page is too wide"); const s = document.querySelector("#land").getBoundingClientRect(); if (s.left < m.left || s.right > m.right) o.push("choice of the country leaves the map"); for (const b of document.querySelectorAll("#zoom button")) { const z = b.getBoundingClientRect(); if (z.width && z.left < s.right && z.right > s.left && z.top < s.bottom && z.bottom > s.top) { o.push("the choice covers the zoom buttons"); break; } } for (const k of KS) { const [x, y] = I[k].l[0], u = x * V.s + V.x + m.left, v = y * V.s + V.y + m.top; if (u > s.left && u < s.right && v > s.top && v < s.bottom) o.push("the choice covers " + I[k].n); }
        return o; }, c); if (e.length) bad.push(`${c}${w ? " phone" : ""}: ${e.slice(0, 5).join(", ")}`); await p.close();
    }
  }));
  ok(!bad.length, `every country opens, its cities are in it, no name covers another one ${bad.length ? "\n     " + bad.join("\n     ") : ""}`); await ctx.close();

  { // the longest names of countries on a small phone
    const over = []; for (const de of [false, true]) if (!de || fs.existsSync(path.join(__dirname, "../geoguessr/de", PAGE))) for (const c of ["AE", "BA", "DO", "GB"]) { const p = await open("?set=" + c, {de, w:320, h:640}); if (await p.evaluate(() => { const s = document.querySelector("#land").getBoundingClientRect(); return document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll("#zoom button")].some(b => { const z = b.getBoundingClientRect(); return z.left < s.right && z.right > s.left && z.top < s.bottom && z.bottom > s.top; }); })) over.push((de ? "de " : "") + c); await p.ctx.close(); }
    ok(!over.length, "320 px: the choice of the country leaves the zoom buttons free " + over);
  }
  { // the choice of the country
    const p = await open("?set=FR"); ok(await p.$eval("#land span", e => e.textContent) === "France", "the chosen country is on the map");
    await Promise.all([p.waitForNavigation(), p.select("#land select", "GR")]); await sleep(200); ok(await p.evaluate(() => D.land === "GR" && (location.pathname.endsWith("/cities-world-gr.html") || location.search.includes("set=GR")) && Object.keys(I).every(k => k.startsWith("GR")) && C.layers.length === 2), "another country: its map, its cities, only the levels it has");
    await p.goto(base + PAGE); await sleep(200); ok(await p.evaluate(() => D.land) === "GR", "the page opens the last country again");
    await p.goto(base + PAGE + "?mode=next&find=Rennes"); await sleep(200); ok(await p.evaluate(() => D.land === "FR" && document.querySelector("#info strong")?.textContent === "Rennes"), "a city from the search of the overview opens in its country");
    await p.goto(base + PAGE + "?set=GR&start"); await sleep(200); const q = await p.evaluate(() => { const o = []; while (live()) { o.push(document.querySelector("#num").innerText.includes(I[Q.key].w)); answer(Q.key); if (o.length > 20) break; } return {all:o.every(Boolean), n:o.length, sets:JSON.parse(localStorage.getItem("learn.sets") || "{}")}; });
    ok(q.all && q.n === 10, `${q.n} questions, each with the name in the local script`); const s = Object.values(q.sets)[0]; ok(s?.set === "GR" && s.p > 0, "a perfect round with all cities of a country counts: " + JSON.stringify(s).slice(0, 120));
    ok(await p.evaluate(() => HIST.link({store:C.id, mode:"top", set:"GR", type:"find"})).then(l => l.includes("set=GR")), "the history leads back to this country"); ok(await p.evaluate(() => linkTo({set:"all", type:"find"})).then(l => l.startsWith("learnable-cities-world.html") && l.includes("set=GR")), "links of duels and challenges name the country"); ok(!p.errs.length, "no errors " + p.errs.slice(0, 3)); await p.ctx.close();
  }
  { // road map: no dots, the nearest city counts
    const p = await open("?set=DE&view=road&start"); await sleep(300); const h = await p.evaluate(() => { const k = Q.key, [x, y] = I[k].l[0], m = map.getBoundingClientRect(); return {k, u:x * V.s + V.x + m.left + 9, v:y * V.s + V.y + m.top + 9, dots:Object.values(tiny).filter(e => +getComputedStyle(e).fillOpacity > 0).length, name:[...map.querySelectorAll("text.town")].some(e => e.getClientRects().length && KS.some(k => I[k].n === e.textContent))}; });
    ok(!h.dots && !h.name, "road map: neither dots nor names of the asked cities"); await p.mouse.click(h.u, h.v); await sleep(100); ok(await p.evaluate(k => Q?.key !== k && !Q?.reveal, h.k), "a click close to the city is right"); await p.ctx.close();
  }
  { // names in both languages, links between the maps
    const p = await open("?set=TH"), en = await p.evaluate(() => [Object.values(I)[0].n, Object.values(I)[0].w, document.querySelector("#related a").getAttribute("href")]); ok(en[0] === "Bangkok" && /[\u0e00-\u0e7f]/.test(en[1]) && /thailand/.test(en[2]), "English: " + en); await p.goto(base + "learnable-phone-codes-thailand.html"); await sleep(200); ok(await p.evaluate(() => !!document.querySelector('#related a[href="learnable-cities-world.html?set=TH"]')), "the other maps of a country lead here"); await p.ctx.close();
    if (fs.existsSync(path.join(__dirname, "../geoguessr/de", PAGE))) { const g = await open("?set=IT", {de:true}), d = await g.evaluate(() => { const v = Object.values(I).find(v => v.n === "Milano"); return [document.querySelector("#land span").textContent, v?.x, LEARN_DATA.base.names.map(n => n[0]).join()]; }); ok(d[0] === "Italien" && d[1] === "Mailand" && /Schweiz/.test(d[2]) && !/Austria|France|Germany/.test(d[2]), "German: " + d); ok(!g.errs.length, "no errors " + g.errs.slice(0, 3)); await g.screenshot({path:`${out}/cities_de.png`}); await g.ctx.close(); }
  }
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
