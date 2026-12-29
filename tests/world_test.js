// World map: the sea around islands, territories, the quizzes with two answers, only Street View countries, the road map. And on every engine: right answers are animated and can be still.
const pp = require(process.argv[2]), b = process.argv[3], out = process.argv[4], z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js")); let fails = 0;
  const run = async (name, page, size, lang, f) => {
    const c = await br.createBrowserContext(), p = await c.newPage(), bad = [], ok = (v, t) => { if (!v) bad.push(t); }; p.on("pageerror", e => bad.push(e.message));
    await p.setViewport({width:size[0], height:size[1], isMobile:size[0] < 500, hasTouch:size[0] < 500}); await p.evaluateOnNewDocument(l => Object.defineProperty(navigator, "languages", {get:() => [l]}), lang);
    try { await p.goto(b + (lang === "de" ? "de/" : "") + page); await z(400); await f(p, ok); } catch (e) { bad.push(e.message); }
    if (bad.length) { fails++; await p.screenshot({path:`${out}/world_${name.replace(/\W+/g, "_")}.png`}).catch(() => 0); } console.log(bad.length ? `FAIL ${name}: ${bad.join(" | ").slice(0, 900)}` : `ok ${name}`); await c.close();
  };
  const W = "learnable-world.html", PC = [1300, 800], over = (p, s) => p.evaluate(s => { const q = document.querySelector(s), e = q && getComputedStyle(q); return !!q && q.offsetHeight > 0 && e.visibility !== "hidden"; }, s);
  await Promise.all([
    run("territories after their country", W, PC, "en", async (p, ok) => {
      await p.goto(p.url().split("?")[0] + "?sv=0&terr=1"); await z(500);
      const r = await p.evaluate(() => { opt.keep = true; picker.close?.(); begin(null, false, "europe"); const all = Q.keys.length; let late = 0, i = 0; while (live() && i++ < 300) { const k = Q.right[0], n = Q.asked; if (I[k].t && solvedAt(I[k].t) === "done") late++; answer(k); if (Q.asked === n) return { stuck: k, late, all }; if (live() && Q.reveal) { clearTimeout(wait); ask(); } } return { late, all, live: live() }; });
      ok(!r.stuck && !r.live && r.late > 0, "a territory can be answered when its country is solved: " + JSON.stringify(r));
    }),
    run("islands and territories", W, PC, "en", async (p, ok) => {
      await p.evaluate(() => { setLayer("country"); fit([2150, 1080, 2600, 1400], true); }); await z(700);
      const at = await p.evaluate(() => { const r = map.getBoundingClientRect(), o = {}; for (const k of ["MH", "FM", "KI", "SB", "VU", "TV"]) { o[k] = 0; for (const e of document.querySelectorAll(`#map .zone[data-k="${k}"]`)) { const q = e.getBoundingClientRect(); for (let i = 0; i < 400 && !o[k]; i++) { const x = q.left + q.width * (i % 20 + .5) / 20, y = q.top + q.height * ((i / 20 | 0) + .5) / 20, h = document.elementFromPoint(x, y); if (h?.classList.contains("zone") && h.dataset.k === k) o[k] = [x, y]; } } } return o; });
      for (const k in at) { ok(at[k], "sea of " + k); if (at[k]) { await p.mouse.move(...at[k]); await z(120); ok((await p.$eval("#code", e => e.innerText)).includes(await p.evaluate(k => I[k].n, k)), "pointing at the sea shows " + k); } }
      const r = await p.evaluate(() => { const o = []; type = "find"; for (const [k, own] of [["DK", "GL"], ["FR", "RE"], ["US", "PR"]]) { for (const o of ["JP", "AD", "ZW", "AR", "FJ", "CA"]) if (Q?.key !== k) begin(["country/" + o, "country/" + k]); if (Q.key !== k) { o.push("asked " + Q.key); continue; } const had = Q.solved.size; answer(own); const t = document.querySelector("#msg").innerText; if (Q.solved.size !== had + 1) o.push(own + " did not count for " + k); if (!t.includes(I[own].n)) o.push("no text about " + own); stop(); } return o; }); ok(!r.length, r.join(", "));
    }),
    run("names of islands", W, PC, "de", async (p, ok) => {
      const seen = () => p.evaluate(() => [...document.querySelectorAll("#map .isle")].filter(e => e.getBoundingClientRect().width).map(e => e.textContent)); await p.evaluate(() => setLayer("country")); await z(200); ok(!(await seen()).length, "none on the whole map");
      for (const [n, box, k] of [["Tobago", 2, "TT"], ["Kreta", 3, "GR"], ["Sulawesi", 3, "ID"]]) { await p.evaluate((k, n) => { const c = GEO.isles.find(a => a[0] === n), m = Math.max(c[3], c[4], 5); fit([c[1] - m * 2, c[2] - m * 2, c[1] + m * 2, c[2] + m * 2], true); }, k, n); await z(500); if (n === "Tobago") { const r = await p.evaluate(() => { const c = GEO.isles.find(a => a[0] === "Tobago"), m = map.getBoundingClientRect(); return [m.left + c[1] * V.s + V.x, m.top + c[2] * V.s + V.y]; }); await p.mouse.move(...r); for (let i = 0; i < 6; i++) { await p.mouse.wheel({deltaY:-240}); await z(90); } await p.mouse.move(20, 20); } await z(600); const s = await seen(); ok(s.includes(n), n + " is missing: " + s.slice(0, 8)); if (n === "Tobago") await p.screenshot({path:`${out}/isles.png`}); }
      await p.evaluate(() => begin()); await z(300); ok(!(await seen()).length, "names of islands in a quiz: " + await seen());
    }),
    run("driving side", W, PC, "en", async (p, ok) => {
      const r = await p.evaluate(() => { setLayer("side"); const o = [], v = Object.entries(I).filter(([, i]) => !i.t && !i.skip), n = s => v.filter(([k]) => sideOf(k) === s).length, t = document.querySelector("#panel").innerText; if (!t.includes(n("L") + " countries") || !t.includes(n("R") + " countries")) o.push("numbers differ from the data: " + n("L") + "/" + n("R")); for (const [k, s] of Object.entries({GB:"L", JP:"L", TH:"L", IN:"L", ZA:"L", AU:"L", MM:"R", US:"R", FR:"R", CU:"R"})) if (sideOf(k) !== s) o.push(k); return o; }); ok(!r.length, r.join(", "));
      await p.evaluate(() => begin()); await z(150); const key = await p.evaluate(() => sideOf(Q.key) === "L" ? "ArrowLeft" : "ArrowRight"); await p.keyboard.press(key); await z(200); ok(await p.evaluate(() => Q.solved.size === 1), "arrow key answers");
      await p.evaluate(() => answer(sideOf(Q.key) === "L" ? "R" : "L")); ok(await p.evaluate(() => Q.solved.size === 1 && Q.missed.size === 1), "a wrong side is counted as missed");
    }),
    run("Street View", W, PC, "en", async (p, ok) => {
      const r = await p.evaluate(() => { const o = []; setLayer("view"); const D0 = D.layers.country.items, n = Object.values(D0).filter(v => !v.t && v.sv === 2).length, t = Object.values(D0).filter(v => v.t && v.sv === 2).length, s = document.querySelector("#panel").innerText; if (!s.includes(n + " countries") || !s.includes(t + " territories")) o.push(`numbers differ from the data: ${n}, ${t}`); if (!/Last new country/.test(s)) o.push("no last country"); opt.sv = true; for (const l of ["country", "capital", "side"]) { setLayer(l); const ks = idsOf(l, l === "side" ? "two" : "find").map(f => f.split("/")[1]); if (ks.length < 90 || ks.some(k => D0[k.slice(0, 2)]?.sv !== 2)) o.push(`${l} asks others: ${ks.length} ${ks.filter(k => D0[k.slice(0, 2)]?.sv !== 2).slice(0, 5)}`); } opt.sv = false; return o; }); ok(!r.length, r.join(", "));
      await p.evaluate(() => { setLayer("country"); picker.open(); }); await z(150); ok(/In GeoGuessr/.test(await p.$eval("#panel", e => e.innerText)), "choice in the quiz picker");
      { const r = await p.evaluate(() => { const was = opt.sv, look = v => { setSv(v); picker.close(); begin(); const h = document.createElement("div"); h.innerHTML = Chips.html(infoNow()); stop(); const c = h.querySelector(".scope"); return c && [c.innerText || c.textContent, c.classList.contains("low"), c.title]; }, a = look(true), b = look(false); setSv(was); return [a, b]; }); ok(r[0] && /Only in GeoGuessr/.test(r[0][0]) && !r[0][1] && /never come up/.test(r[0][2]) && !r[1], "the result says in words that countries are left out: " + JSON.stringify(r)); await p.evaluate(() => { setLayer("country"); picker.open(); }); await z(150); }
    }),
    run("lesson keeps the map", W, PC, "en", async (p, ok) => {
      await p.evaluate(() => setLayer("country")); await p.evaluate(() => { setLayer("capital"); document.querySelector("#learn").click(); }); await z(500); ok(await p.evaluate(() => !!lesson), "lesson open"); await p.keyboard.press("Escape"); await z(300); if (await p.evaluate(() => !!lesson)) await p.evaluate(() => document.querySelector("#learn").click()); await z(300); ok(await p.evaluate(() => !lesson && mode === "capital"), "still on the capitals: " + await p.evaluate(() => mode));
      await p.evaluate(() => { begin(); stop(); }); await z(200); ok(await p.evaluate(() => mode === "capital"), "also after a quiz");
    }),
    run("road map", W, PC, "en", async (p, ok) => {
      ok(!await p.evaluate(() => document.querySelector("#map .b-road")), "drawn before it is needed"); await p.evaluate(() => { setLayer("country"); setRoad(true); fit([1150, 780, 1420, 950], true); }); await z(700);
      const s = await p.evaluate(() => ({road:document.querySelectorAll("#map .b-road").length, text:document.querySelector("#map").textContent})); ok(s.road, "roads"); for (const n of ["Paris", "Madrid", "Rome"]) ok(s.text.includes(n), "city " + n); await p.evaluate(() => { setRoad(false); setLayer("capital"); fit([1150, 780, 1420, 950], true); }); await z(700); ok(!await p.evaluate(() => [...document.querySelectorAll("#map text")].some(e => e.textContent === "Barcelona" && e.getBoundingClientRect().width)), "other cities between the capitals");
    }),
    run("phone in German", W, [390, 800], "de", async (p, ok) => {
      for (const l of ["country", "capital", "side", "view"]) { await p.evaluate(l => setLayer(l), l); await z(150); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l + " is too wide"); }
      await p.evaluate(() => { setLayer("side"); begin(); }); await z(200); ok(/Links[\s\S]*Rechts/.test(await p.$eval("#picks", e => e.innerText)), "buttons"); await p.evaluate(() => answer(sideOf(Q.key))); ok(await p.evaluate(() => Q.solved.size === 1), "right answer counts"); await z(100); ok(await p.evaluate(() => !/undefined|\{\d\}/.test(document.body.innerText)), "holes in a text");
    }),
    ...[[W, "new"], ["learnable-phone-codes-argentina.html", "old"]].map(([g, n]) => run("animated answers, " + n, g, PC, "en", async (p, ok) => {
      await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"no-preference"}]); // the machines at GitHub have it switched off
      const right = () => p.evaluate(() => { answer(Array.isArray(Q.right) && !Q.right.includes(Q.key) ? Q.right[0] : Q.key); const y = document.querySelector("#msg .yes"), q = document.querySelector("#hud .plus1"), r = q?.getBoundingClientRect(), s = document.querySelector("#score").getBoundingClientRect(); return {yes:y && getComputedStyle(y).animationName, plus:q?.textContent, near:r && Math.abs(r.top - s.top) < 30 && r.right <= s.left + 2 && r.left >= document.querySelector("#panel").getBoundingClientRect().left, score:s.top}; });
      await p.evaluate(() => begin()); await z(150); const a = await right(); ok(a.yes === "yes", "line moves in " + JSON.stringify(a)); ok(a.plus === "+3" && a.near, "+3 beside the score " + JSON.stringify(a)); await z(300); await p.screenshot({path:`${out}/plus_${n}.png`}); await z(1500); ok(!await over(p, "#hud .plus1"), "+1 is gone");
      const top = await p.$eval("#score", e => e.getBoundingClientRect().top); ok(top === a.score, "the score does not move"); await p.evaluate(() => { Settings.open("view"); document.querySelector("#oLively").click(); Settings.close(); }); const s = await right(); ok(s.yes === "none" && !s.plus, "switched off " + JSON.stringify(s));
      await p.reload(); await z(400); ok(await p.evaluate(() => (Settings.open("view"), !document.querySelector("#oLively").checked) && document.body.classList.contains("still")), "the choice is kept");
    }))
  ]);
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
