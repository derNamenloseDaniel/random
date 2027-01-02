// In a quiz nothing on the map comes or goes with an answer, except the label of the answered place: every name of a town, state or country that is there before the first answer
// is there after each one, at the same place, and no new one appears. Phone codes may write the town the solution names (class "told"). Answer labels lie on no name and keep their place.
// node still_test.js <puppeteer> <base url> <outdir> [page,page or all] [widths]. Right answers one after the other, one wrong answer and its correction, then a second round zoomed in. Code map and road map.
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms));
const ALL = ["provinces-canada", "states-usa", "provinces-spain", "states-germany", "provinces-vietnam", "highways-usa", "road-letters-spain", "plates-world", "bollards-world", "cities-world", "phone-codes-argentina", "phone-codes-germany", "phone-codes-spain"];
const pages = !process.argv[5] || process.argv[5] === "all" ? ALL : process.argv[5].split(","), sizes = (process.argv[6] || "1366,390").split(",").map(Number); let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + m); };
const SEE = () => { // what is written on the map: names = everything to go by, own = labels of the places that are asked. x, y: the point the text is fixed to, so bold letters do not count as a move
  window.see = () => {
    const svg = document.querySelector("#map"), key = new Map(typeof main === "undefined" ? [] : [...main.pool].map(([k, g]) => [g, k])), names = [], own = [], all = typeof main === "undefined" ? svg.querySelectorAll("text") : main.over.querySelectorAll("text,image,.sh"), r = svg.getBoundingClientRect();
    for (const e of all) { if (e.closest(".sh") && !e.classList.contains("sh") || !e.getClientRects().length || getComputedStyle(e).visibility === "hidden") continue; const g = e.closest("g"), k = key.get(e.parentNode) || key.get(g) || "", b = e.getBoundingClientRect(), m = e.getScreenCTM(), at = a => +(e.getAttribute(a) || 0);
      if (b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom) continue; const d = e.tagName === "text" ? b.height * .22 : 2, o = {t:e.dataset?.n || e.textContent || k, x:m.a * at("x") + m.e, y:m.d * at("y") + m.f, told:e.classList.contains("told"), aside:!!(g?.aside || e.aside) /* it makes room for the magnifier as long as that is there */, c:e.getAttribute("class"), b:[b.left + 1.5, b.top + d, b.right - 1.5, b.bottom - d]};
      const mine = typeof main === "undefined" ? /\blab\b/.test(o.c) : /^[ntisl]/.test(k) && !/\bfar\b/.test(o.c); if (mine) own.push({...o, k:k || e.dataset.of}); else names.push(o); }
    return {names, own, view:[V.x, V.y, V.s].map(v => v.toFixed(3)).join()};
  };
  window.rightKey = () => typeof L !== "undefined" && typeof L === "object" && L.clues ? Q.right?.find(k => !Q.hits?.has?.(k)) || I[Q.key].on.find(k => !Q.hits?.has?.(k)) : Q.key;
  window.frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
};
(async () => {
  require("fs").mkdirSync(out, {recursive:true}); const br = await pp.launch(require("./browser.js"));
  async function run(page, w) {
    const c = await br.createBrowserContext(), p = await c.newPage(), touch = w < 800; p.on("pageerror", e => ok(false, `${page} ${w}: ${e.message}`)); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]); await p.evaluateOnNewDocument(() => { try { localStorage.setItem("learn.tip", "1"); } catch {} });
    await p.setViewport({width:w, height:touch ? 844 : w > 1400 ? 900 : 768, hasTouch:touch, isMobile:touch}); await p.goto(`${base}learnable-${page}.html`); await p.evaluate(SEE); await p.evaluate(() => document.fonts.ready); await sleep(300);
    for (const m of await p.evaluate(() => typeof L === "undefined" ? [2, 3] : C.layers.map(l => l.id))) {
      await p.evaluate(m => typeof L === "undefined" ? setMode(m) : setLayer(m), m); const roads = await p.evaluate(() => typeof L === "undefined" ? !!GEO : !!GEO && !document.querySelector("#vMap")?.hidden);
      for (const road of roads ? [false, true] : [false]) for (const zoom of [false, true]) {
        const r = await p.evaluate(async (road, zoom) => {
          setRoad(road); begin(); await frames(); if (zoom) { for (let i = 0; i < 3; i++) document.querySelector("#zi").click(); await new Promise(r => setTimeout(r, 450)); } await frames();
          let from = see(), place = {}, moved = 0, looks = 0; const bad = {gone:new Set(), fresh:new Set(), on:new Set(), jump:new Set()}, start = from.names.length, same = (a, b) => a.t === b.t && (a.aside || b.aside) || a.t === b.t && Math.abs(a.x - b.x) < .8 && Math.abs(a.y - b.y) < .8, hit = (a, b) => a.b[0] < b.b[2] && a.b[2] > b.b[0] && a.b[1] < b.b[3] && a.b[3] > b.b[1];
          const look = what => { if (!live()) return; const now = see(); looks++; if (now.view !== from.view) { moved++; from = now; place = {}; return; } // the map went to an answer outside of the view: a new start
            for (const a of from.names) if (!a.told && !now.names.some(b => same(a, b))) bad.gone.add(`${a.t} (${what})`); for (const b of now.names) if (!b.told && !from.names.some(a => same(a, b)) ) bad.fresh.add(`${b.t} (${what})`);
            for (const a of now.own) for (const b of now.names) if (hit(a, b)) bad.on.add(`${a.t} on ${b.t} (${what})`);
            for (const a of now.own) { const id = a.k + a.t, q = place[id] ||= []; if (/wrong/.test(what) || Q.reveal) continue; if (q.length && !q.some(o => Math.hypot(o.x - a.x, o.y - a.y) < .8) && now.own.filter(o => o.k + o.t === id).length <= q.length) bad.jump.add(`${a.t} (${what})`); else if (!q.some(o => Math.hypot(o.x - a.x, o.y - a.y) < .8)) q.push(a); } };
          for (let i = 1; i <= (zoom ? 14 : 9) && live(); i++) { const k = rightKey(), name = typeof L === "undefined" ? k : I[k]?.n || k;
            if (i === 4) { const ks = typeof L === "undefined" ? Object.keys(REG[mode]) : KS, right = typeof L !== "undefined" && L.clues ? I[Q.key].on : [Q.key, ...Array.isArray(Q.right) ? Q.right : []], no = ks.find(q => !right.includes(q) && !(typeof Q.solved !== "undefined" && Q.solved.has(q)) && !document.querySelector(`#view .done[data-k="${q}"]`)); answer(no); await frames(); look(`wrong, ${name}`); if (!live()) break; answer(Q.reveal ? typeof L !== "undefined" && L.clues ? Q.right[0] : Q.key : rightKey()); await frames(); look(`corrected, ${name}`); continue; }
            answer(k); await frames(); look(`${i}. ${name}`); if (i === 3 || i === 9) { await new Promise(r => setTimeout(r, 760)); await frames(); look(`${i}. ${name}, a moment later`); } }
          const res = {start, looks, moved, ...Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [...v]]))}; if (live()) stop(); return res;
        }, road, zoom);
        const id = `${page} ${w} ${m}${road ? ", road map" : ""}${zoom ? ", zoomed in" : ""}`, say = a => a.length ? `${a.length}: ${a.slice(0, 5).join("; ")}` : "";
        const all = await p.evaluate(() => typeof L === "undefined" ? 99 : KS.length); /* Turkey has only 3 zones */ ok(r.looks - r.moved >= Math.min(6, all - 1) && !r.gone.length && !r.fresh.length, `${id}: ${r.start} names stay through ${r.looks} looks${r.moved ? ` (the map moved ${r.moved} times)` : ""} ${r.gone.length ? "gone " + say(r.gone) : ""} ${r.fresh.length ? "new " + say(r.fresh) : ""}`);
        ok(!r.on.length, `${id}: no answer lies on a name ${say(r.on)}`); ok(!r.jump.length, `${id}: answers keep their place ${say(r.jump)}`);
      }
      await p.evaluate(() => setRoad(false));
    }
    await c.close();
  }
  const jobs = pages.flatMap(g => [...sizes, ...g === "provinces-canada" ? [1440] : [] /* Saskatoon is on the map from here on, the case that was reported */].map(w => [g, w])); await Promise.all([...Array(2)].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await run(...j); } catch (e) { ok(false, `${j}: ${e.message}`); } } }));
  await br.close(); console.log(fails ? `${fails} FAILED` : `ALL PASSED, ${n} checks`); process.exit(fails ? 1 : 0);
})();
