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
      const s = ".trow img"; await z(500); await loaded(); /* without its picture it has no size and cannot be clicked */ ok(await p.$eval(s, e => e.getBoundingClientRect().height >= 36), t + "the pictures of the lesson are large enough");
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
    await p.evaluate(() => document.querySelector("#tx")?.click()); await z(120); ok(!await p.$("#tx"), t + "the lesson is closed");
    if (await p.evaluate(() => L.ask === "image" || !!L.clues)) {
      await p.evaluate(() => { if (!Q) begin(); }); await is("#num"); await z(400);
      if (await p.$("#num img")) {
        const name = await p.evaluate(() => I[Q.key].n); touch ? await p.tap("#num img") : await p.click("#num img"); ok(await is("#look[open]"), t + "a question can be looked at closely");
        ok(await p.evaluate(n => { const d = document.querySelector("#look"); return !!d && !d.innerText.includes(n) && !d.querySelector(".lk>i, .hook, a, [data-cmp]"); }, name), t + "without rings, name and link"); await p.keyboard.press("Escape"); ok(await gone("#look") && await p.evaluate(() => !!Q && !Q.over), t + "the quiz goes on");
      }
    }
    for (const l of await p.evaluate(() => C.layers.filter(l => Object.values(window.LEARN_PHOTOS?.[l.id] || {}).some(a => a[0].q)).map(l => l.id))) await two(p, l, t + l + ": ");
    await c.close();
  }
  // A photo in two versions: with the name of the area only where the area is no secret (panel, viewer, lesson, introduction), without it on the map and in every question
  async function two(p, l, t) {
    const shown = (name, where, not = "#none", least = 1) => p.evaluate((l, name, where, not) => {
      const set = new Set(Object.values(LEARN_PHOTOS[l]).map(a => a[0][name ? "f" : "q"])), us = [...document.querySelectorAll(where)].filter(e => /^(img|image)$/i.test(e.tagName) && !e.closest(not)).map(e => (e.getAttribute("src") || e.getAttribute("href") || "").replace(/^.*?(?=img\/)/, "")).filter(u => /\/photo\//.test(u));
      return {n:us.length, bad:us.filter(u => !set.has(u))}; }, l, name, where, not).then(r => [r.n >= least && !r.bad.length, `${r.n} ${r.bad.slice(0, 3)}`]), say = (r, m) => ok(r[0], `${t}${m} (${r[1]})`), OPEN = "#read,#info,#look,.trow";
    await p.evaluate(l => { stop(); setLayer(l); show(null); for (const d of document.querySelectorAll("#panel details")) d.open = true; }, l); await z(500); const n = await p.evaluate(l => Object.keys(LEARN_PHOTOS[l]).length, l);
    say(await shown(false, "#map image", "#none", 3), "the map shows them without the name"); say(await shown(true, "#read .gal img", "#none", n), "the introduction shows all with the name"); say(await shown(false, "img,image", OPEN), "nothing else has the name on it");
    ok(await p.evaluate(() => [...document.querySelectorAll("#read .gal figure")].every(e => e.querySelector("strong")?.textContent.trim() === I[e.dataset.cmp].n && e.querySelector("img").getAttribute("src").endsWith(LEARN_PHOTOS[mode][e.dataset.cmp][0].f)) && document.querySelectorAll("#read .gal ~ p a").length >= 2), t + "each with its own name, author and license below");
    for (const k of await p.evaluate(l => Object.keys(LEARN_PHOTOS[l]), l)) { await p.evaluate(k => show(k), k); const r = await shown(true, "#info img"), c = await p.$eval("#info figcaption", e => e.querySelectorAll("a").length === 2 && /, (cropped|zugeschnitten)$/.test(e.textContent)).catch(() => false); if (!r[0] || !c) say([false, r[1]], `the panel of ${k}: with the name, author, license and what was changed`); }
    say(await shown(true, "#info img"), "the panel shows it with the name"); await p.evaluate(() => { const e = document.querySelector("#info .pic img"); e.scrollIntoView({block:"center"}); e.click(); }); await z(200); say(await shown(true, "#look img", "#none", 2), "the viewer, too"); await p.keyboard.press("Escape"); await z(100);
    for (const type of await p.evaluate(() => typesOf(L))) { // every question of every kind of quiz, and after a wrong answer
      await p.evaluate(type => { show(null); setType(type); fillSets("all"); begin(); }, type); await z(250); let r = [true, ""], m = 0, w = [true, ""];
      ok(await p.evaluate(() => { const e = document.querySelector("#read"); return !e.querySelector(".gal") || !e.getClientRects().length; }), `${t}${type}: the introduction with the answers is gone`);
      for (let i = 0; i < n; i++) { const a = await shown(false, "img,image", "#read,#info", 0); if (!a[0]) r = a; m += +a[1].split(" ")[0]; await p.evaluate(() => { const k = Q.key; answer(KS.find(q => q !== k && LEARN_PHOTOS[mode][q])); }); const b = await shown(false, "img,image", "#read,#info", 0); if (!b[0]) w = b; await p.evaluate(() => { if (Q && !Q.over) answer(Q.key); }); await z(30); }
      say([r[0] && m >= n, m + " " + r[1]], `${type}: no question shows a name`); say(w, `${type}: nor does a wrong answer`); await p.evaluate(() => { stop(); });
    }
    await p.evaluate(() => document.querySelector("#learn").click()); await z(300); for (let i = 0; i < 9 && await p.$("#tb:not(:disabled)"); i++) { await p.click("#tb"); await z(100); } for (let i = 0; i < 9 && !await p.$(".trow img"); i++) { if (await p.$(".gal img:not(#read *)")) say(await shown(true, ".gal img:not(#read *)"), "the first step of the lesson: with the name"); await p.click("#tn"); await z(150); } say(await shown(true, ".trow img", "#none", 1), "the lesson shows it with the name"); await p.click("#tx").catch(() => {});
  }
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await run(j); } catch (e) { ok(false, j.join(" ") + " stopped: " + e.message.split("\n")[0]); } } }));
  await b.close(); console.log(`${bad ? bad + " FAILED" : "ALL PASSED"} ${n} checks`); process.exit(bad ? 1 : 0);
})();
