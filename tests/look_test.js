/* Pictures from close up (learn/look.js): large beside the mouse, the viewer with zoom, photos and comparison, rings that sit inside the picture, and nothing given away in a quiz.
   node look_test.js <puppeteer-core> <base url> <shots dir> [page names, comma-separated] */
const [, , pc, base, out, only = ""] = process.argv, pp = require(pc), fs = require("fs"), path = require("path"); let bad = 0, n = 0; const ok = (v, t) => { n++; if (!v) bad++; console.log((v ? "ok   " : "FAIL ") + t); }, z = ms => new Promise(r => setTimeout(r, ms));
const G = path.join(__dirname, "../geoguessr"), all = fs.readdirSync(G).filter(f => /^learnable-.*\.html$/.test(f) && fs.readFileSync(path.join(G, f), "utf8").includes("learn/look.js")).map(f => f.slice(10, -5));
(async () => {
  const b = await pp.launch(require("./browser.js")), jobs = (only ? only.split(",") : all).flatMap(f => [[f, 1366, 768, ""], [f, 390, 844, "de/"]]);
  async function run([f, w, h, de]) {
    const c = await b.createBrowserContext(), p = await c.newPage(), t = `${f} ${w}: `, touch = w < 500; p.on("pageerror", e => ok(false, t + e.message)); await p.setViewport({ width: w, height: h, hasTouch: touch, isMobile: touch });
    const is = (s, ms = 2000) => p.waitForSelector(s, { timeout: ms }).then(() => true, () => false), gone = s => p.waitForFunction(s => !document.querySelector(s), { timeout: 2000 }, s).then(() => true, () => false);
    await p.evaluateOnNewDocument(() => { localStorage.setItem("learn.tip", "1"); localStorage.setItem("learn.lang", location.pathname.includes("/de/") ? "de" : "en"); }); await p.goto(base + de + `learnable-${f}.html${f === "daily" ? "?start" : ""}`); await p.waitForFunction(() => typeof Look !== "undefined" && typeof KS !== "undefined");
    const loaded = () => p.waitForFunction(() => [...document.images].every(e => { if (e.closest("#look, .trow, #info")) { e.loading = "eager"; return e.complete && e.naturalWidth > 0; } return true; }), { timeout: 6000 }).then(() => true, () => false);
    const marks = await p.evaluate(() => C.layers.flatMap(l => Object.entries(l.marks || {}).flatMap(([k, m]) => { const q = k.split("/"), it = D.layers[l.id].items[q[0]]; return [it && (!q[1] || it.pics?.[q[1] - 2]) ? "" : `${k}: no such item`, ...m.map(x => x.length === 5 && x.slice(0, 4).every(v => v >= 0 && v <= 100) && x[0] + x[2] <= 100.5 && x[1] + x[3] <= 100.5 && x[2] >= 3 && x[3] >= 3 && x[4].trim() ? "" : `${k}: ${x}`), m.length > 4 ? `${k}: too many` : ""]; })).filter(Boolean));
    ok(!marks.length, t + "every ring lies in its picture: " + marks.slice(0, 4));
    const lesson = await p.$("#learn"); /* the quiz of the day has none, it runs at once */ if (lesson) await p.click("#learn"); await z(150); const found = async () => { for (let i = 0; i < 8; i++) { if (await p.$(".trow img")) return true; if (!await p.$("#tn")) return false; await p.click("#tn"); await z(120); } return false; };
    if (lesson && await found()) {
      const s = ".trow img"; await z(500); ok(await p.$eval(s, e => e.getBoundingClientRect().height >= 36), t + "the pictures of the lesson are large enough");
      if (!touch) {
        await p.hover(s); ok(await is("#lktip.on"), t + "large beside the mouse"); ok(await p.evaluate(() => { const r = document.querySelector("#lktip")?.getBoundingClientRect(); return !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), t + "all of it on the screen");
        await p.mouse.move(5, 5); ok(await gone("#lktip"), t + "gone with the mouse");
      }
      touch ? await p.tap(s) : await p.click(s); ok(await is("#look[open]"), t + "a click opens it"); await z(200); ok(await loaded(), t + "every picture loads"); await p.screenshot({ path: `${out}/look_${f}_${w}.png` });
      ok(await p.evaluate(() => { const d = document.querySelector("#look"); return d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth && [...d.querySelectorAll(".lkstage>.lk>i")].every(e => { const a = e.getBoundingClientRect(), i = d.querySelector(".lkstage img").getBoundingClientRect(); return a.left >= i.left - 2 && a.right <= i.right + 2 && a.top >= i.top - 2 && a.bottom <= i.bottom + 2; }); }), t + "fits, rings on the picture");
      const size = () => p.$eval(".lkstage img", e => Math.round(e.getBoundingClientRect().height)), a = await size(); await p.click("[data-look=in]"); const g = await size(); ok(g > a * 1.4, t + `zoom in ${a} ${g}`); await p.click("[data-look=out]"); ok(Math.abs(await size() - a) < 3, t + "and out");
      if (await p.$("[data-cmp][aria-pressed=false]")) { const o = await p.$eval("#look h2", e => e.textContent); await p.evaluate(() => document.querySelector("[data-cmp][aria-pressed=false]").click()); ok(await p.$eval("#look h2", e => e.textContent) !== o, t + "compare with another one"); }
      await p.keyboard.press("Escape"); ok(await gone("#look") && await p.$("#tx"), t + "Esc closes only the picture");
    }
    await p.click("#tx").catch(() => {}); await z(120);
    if (await p.evaluate(() => L.ask === "image" || !!L.clues)) {
      await p.evaluate(() => { if (!Q) begin(); }); await is("#num"); await z(400);
      if (await p.$("#num img")) {
        const name = await p.evaluate(() => I[Q.key].n); touch ? await p.tap("#num img") : await p.click("#num img"); ok(await is("#look[open]"), t + "a question can be looked at closely");
        ok(await p.evaluate(n => { const d = document.querySelector("#look"); return !!d && !d.innerText.includes(n) && !d.querySelector(".lk>i, .hook, a, [data-cmp]"); }, name), t + "without rings, name and link"); await p.keyboard.press("Escape"); ok(await gone("#look") && await p.evaluate(() => !!Q && !Q.over), t + "the quiz goes on");
      }
    }
    await c.close();
  }
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await run(j); } catch (e) { ok(false, j.join(" ") + " stopped: " + e.message.split("\n")[0]); } } }));
  await b.close(); console.log(`${bad ? bad + " FAILED" : "ALL PASSED"} ${n} checks`); process.exit(bad ? 1 : 0);
})();
