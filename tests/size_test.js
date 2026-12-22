// which cities show: whole country, and the same view as the Google Maps screenshot (about 52 px per degree). node size_test.js <puppeteer> <base> <out>
const pp = require(process.argv[2]), z = ms => new Promise(r => setTimeout(r, ms)); let f = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) f++; };
(async () => {
  const br = await pp.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
  try {
    for (const W of ["argentina", "vietnam"]) await Promise.all([2, 3].flatMap(m => ["code", "road"].map(async v => {
      const ctx = await br.createBrowserContext(), p = await ctx.newPage(), er = []; // own window: screenshots of tabs in the background can hang
      p.on("pageerror", e => er.push(e.message)); await p.setViewport({ width: 1440, height: 900 }); await p.goto(process.argv[3] + `learnable-phone-codes-${W}.html?mode=${m}&view=${v}`); await z(500);
      for (const s of [1, 2.3]) {
        const zoomIn = () => p.evaluate((s, W) => { if (s > 1) { const k = W === "argentina" ? 2.6 : fitted().s * 2.3, c = W === "argentina" ? [200, 340] : [200, 150]; V = keep({ s: k, x: map.clientWidth / 2 - c[0] * k, y: map.clientHeight / 2 - c[1] * k }); apply(); } return V.s; }, s, W);
        for (let i = 0; i < 6; i++) { const want = await zoomIn(); await z(150); if (Math.abs(await p.evaluate(() => V.s) - want) < .01) break; } // on a slow computer the page still fits the map to its size once
        const see = () => p.evaluate(() => [...view.querySelectorAll(".b-city,.town")].map(e => [e.textContent, (GEO.base.cities.find(c => c[0] === e.textContent || C.short?.[c[0]] === e.textContent) || [, , , "?"])[3]])), o = await see(), n = `${W} ${m} ${v} ${s}x`;
        await p.screenshot({ path: `${process.argv[4]}/gm_${W}_${m}_${v}_${s > 1 ? "near" : "all"}.png`, clip: { x: 0, y: 65, width: 1165, height: 835 } });
        const t = o.map(x => x[0]); ok(new Set(t).size === t.length, `${n}: ${t.length} cities, none twice: ${o.map(x => x.join(" ")).join(", ")}`);
        if (W === "argentina") { ok(!t.includes("Santa Isabel") && (m === 3 || t.includes("Santa Rosa")), "   Santa Rosa before Santa Isabel"); if (s > 1) ok(["Santa Rosa", "Mendoza", "Córdoba", "Bahía Blanca", "Mar del Plata", "Neuquén", "Buenos Aires"].every(c => t.includes(c)), "   the big ones of Google Maps are there: " + ["Santa Rosa", "Mendoza", "Córdoba", "Bahía Blanca", "Mar del Plata", "Neuquén", "Buenos Aires", "Rosario"].filter(c => !t.includes(c))); }
      }
      const bad = []; for (const k of await p.evaluate(() => Object.keys(REG[mode]))) { await p.evaluate(k => { show(k); }, k); const t = await p.evaluate(() => [...view.querySelectorAll(".b-city,.town")].map(e => e.textContent)), d = t.filter((x, i) => t.indexOf(x) !== i); if (d.length) bad.push(k + ":" + d); }
      ok(!bad.length, `${W} ${m} ${v}: no name twice while an area is highlighted ${bad.slice(0, 6)}`); ok(!er.length, "   no errors " + er.slice(0, 2)); await ctx.close();
    })));
  } finally { await br.close(); }
  console.log(f ? f + " FAILED" : "ALL PASSED");
})();
