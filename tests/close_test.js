// no close-ups any more: map in the middle, zoom window on hover, main cities show up when zooming in. node close_test.js <puppeteer> <base url> <outdir>
const flip = async (p, tap) => { await (tap || p.touch ? p.tap("#go") : p.click("#go")); if (await p.evaluate(() => picking())) await p.$eval("#pgo", e => e.click()); }; // starts the chosen quiz, or stops the one that runs
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4]; let f = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) f++; }, z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const run = async (W, w, h) => {
    const n = `${W} ${w}`, c = await br.createBrowserContext(), p = await c.newPage(), er = []; p.on("pageerror", e => er.push(e.message)); await p.setViewport({ width: w, height: h }); const big = w > 820;
    const city = W === "argentina" ? ["La Plata", 319.9, 309.5] : ["Hải Phòng"], small = W === "argentina" ? "221" : "221";
    for (const mode of [2, 3]) for (const view of ["code", "road"]) {
      const t = `${n} ${mode}-digit ${view}`; await p.goto(base + `learnable-phone-codes-${W}.html?mode=${mode}&view=${view}`); await z(350);
      const s = await p.evaluate(() => { const m = view.getScreenCTM(), v = map.getBoundingClientRect(), f = D.fit, l = f[0] * m.a + m.e - v.left, r = v.right - (f[2] * m.a + m.e); return { ins: document.querySelectorAll(".insetbox,#insets,.box").length, l: Math.round(l), r: Math.round(r), over: document.documentElement.scrollWidth > innerWidth, thumb: document.querySelector(".t-code").childElementCount }; });
      ok(!s.ins && !s.over && s.thumb > 5 && (!big || Math.abs(s.l - s.r) < 60 || s.l < s.r + 240 && innerWidth < 1250), `${t}: no close-up, map in the middle (${s.l} left, ${s.r} right)`); if (big || mode === 3) await p.screenshot({ path: `${out}/cl_${W}_${w}_${mode}_${view}.png` });
      const k3 = mode === 3 ? small : W === "argentina" ? "11" : "24";
      if (big) { const q = await p.evaluate(k => { const l = REG[mode][k].l[0], m = view.getScreenCTM(); return [l[0] * m.a + m.e, l[1] * m.d + m.f]; }, k3); await p.mouse.move(q[0] - 1, q[1]); await p.mouse.move(...q); await z(150); const L = await p.evaluate(() => { const L = document.querySelector("#lens"), b = L.getBoundingClientRect(), v = map.getBoundingClientRect(); return { on: !L.hidden, k: lens.k, t: [...L.querySelectorAll("text")].map(e => e.textContent), in: b.left >= v.left && b.right <= v.right && b.top >= v.top && b.bottom <= v.bottom, w: b.width }; }); ok(L.on && L.k === k3 && L.in && L.w > 120, `  hover on ${k3} opens the zoom window: ${L.t.slice(0, 5)}`); if (mode === 3) await p.screenshot({ path: `${out}/cl_${W}_${w}_${mode}_${view}_hover.png` }); await p.mouse.move(3, h - 3); await z(80); }
      const seen = await p.evaluate(name => { pinned = null; show(null); const c = GEO.base.cities.find(c => c[0] === name), r = []; for (const z of [2, 3, 4, 5, 6, ...innerWidth < 560 ? [8] : [] /* the map is half as wide there, two towns are as close at 6x as at 3x on a computer */]) { const s = fitted().s * z; V = keep({ s, x: map.clientWidth / 2 - c[1] * s, y: map.clientHeight / 2 - c[2] * s }); apply(); if ([...view.querySelectorAll("text")].some(e => e.textContent === name)) r.push(z); } fit(undefined, true); return r; }, city[0]);
      ok(seen.length >= 2 && seen.includes(6), `  ${city[0]} is there when zoomed in: ${seen.map(v => v + "x")}`);
    }
    await p.goto(base + `learnable-phone-codes-${W}.html?mode=3&view=code`); await z(300); await flip(p); await z(500);
    const q = await p.evaluate(() => { const h = document.querySelector("#hud").getBoundingClientRect(), m = view.getScreenCTM(), v = map.getBoundingClientRect(), o = document.querySelector("#zoom").getBoundingClientRect(); return { free: innerWidth <= 820 || D.fit[2] * m.a + m.e <= h.left + 2, zoom: o.width > 0 && o.top >= v.top - 1 && o.top >= h.top, hit: document.elementFromPoint(o.left + 12, o.top + 12)?.closest("#zoom") != null }; });
    ok(q.free && q.zoom && q.hit, `${n} quiz: country beside the quiz box, zoom buttons usable ${JSON.stringify(q)}`); await p.screenshot({ path: `${out}/cl_${W}_${w}_quiz.png` });
    const s0 = await p.evaluate(() => V.s); await p.click("#zi"); await z(450); ok(await p.evaluate(s => V.s > s * 1.3 && live() && !Q.reveal, s0), "  zooming in does not answer"); await flip(p); await z(450); const e = await p.evaluate(() => { const m = view.getScreenCTM(), v = map.getBoundingClientRect(); return Math.abs((D.fit[0] + D.fit[2]) / 2 * m.a + m.e - (v.left + v.right) / 2); }); ok(!big || e < 60 || w < 1250, `  back in the middle after stopping (${Math.round(e)} px off)`);
    ok(!er.length, `${n} no errors ${er.slice(0, 2)}`); await c.close();
  };
  try { (await Promise.allSettled([run("argentina", 1440, 900), run("vietnam", 1440, 900), run("argentina", 1024, 700), run("argentina", 390, 844), run("vietnam", 390, 844)])).forEach(r => r.status === "rejected" && ok(false, r.reason.stack.slice(0, 500))); } finally { await br.close(); }
  console.log(f ? f + " FAILED" : "ALL PASSED");
})();
