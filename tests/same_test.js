// A code looks the same on the map whether its area or its number in the text is pointed at. node same_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  require("fs").mkdirSync(out, {recursive:true}); const br = await pp.launch(require("./browser.js"));
  async function open(page, w = 1500, h = 900) { const p = await (await br.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]); await p.setViewport({width:w, height:h}); await p.goto(base + page); await sleep(350); return p; }
  // everything drawn on the map, with the look it really has
  const look = p => p.evaluate(() => [...view.querySelectorAll("path,text,circle")].map(e => { const c = getComputedStyle(e); return c.display === "none" ? null : [e.tagName, e.getAttribute("class"), e.dataset.k || e.dataset.of || "", e.textContent, e.getAttribute("x"), e.getAttribute("y"), (e.getAttribute("d") || "").length, c.fill, c.fillOpacity, c.stroke, c.strokeWidth, c.opacity, c.filter, c.transform].join("|"); }).filter(Boolean).sort());
  const diff = (a, b) => [a.filter(x => !b.includes(x)).length, b.filter(x => !a.includes(x)).length, a.length === b.length, a.find(x => !b.includes(x)) || ""], same = d => !d[0] && !d[1] && d[2];
  const place = (p, k) => p.evaluate(k => { const m = view.getScreenCTM(), r = view.querySelector(`.r[data-k="${k}"]`), b = r.getBBox(); for (const [x, y] of [...REG[mode][k].l, ...Array.from({length:900}, (_, i) => [b.x + b.width * (i % 30 + .5) / 30, b.y + b.height * ((i / 30 | 0) + .5) / 30])]) { const X = x * m.a + m.e, Y = y * m.d + m.f; if (document.elementFromPoint(X, Y)?.dataset?.k === k) return [X, Y]; } return null; }, k);
  const away = async p => { await p.mouse.move(6, 6); await sleep(320); };
  async function pair(p, k, ref) { await away(p); const at = await place(p, k); if (!at) return null; await p.mouse.move(...at); await sleep(320); const a = await look(p); await away(p); await ref.hover(); await sleep(320); const b = await look(p); return [a, b]; }
  const lesson = (page, zones, road) => async () => {
    const n = `${page.match(/codes-(\w+)/)[1]}${road ? " road map" : ""}`, p = await open(page + "?mode=3&view=code"); await p.evaluate(() => { document.querySelector("#learn").click(); document.querySelectorAll("#teach [data-go]")[C.lesson.findIndex(s => s.zones)].click(); }); await sleep(200); if (road) { await p.keyboard.press("r"); await sleep(300); }
    for (const z of zones) {
      await p.evaluate(z => { const e = document.querySelector(`[data-zone="${z}"]`); if (e.getAttribute("aria-pressed") !== "true") e.click(); [...document.querySelectorAll("#teach [data-bite]")].at(-1)?.click(); }, z); await sleep(200); await away(p); const calm = await look(p), bad = [], all = await p.$$("#teach .ref-k"); let count = 0;
      for (const e of all) { const k = await e.evaluate(e => e.textContent), v = await p.evaluate(k => !!REG[mode][k] && lesson.on.includes(k), k); if (!v) continue; const r = await pair(p, k, e); if (!r) { bad.push(k + " not reachable"); continue; } count++; const d = diff(...r); if (!same(d)) bad.push(k + " " + d); if (same(diff(r[0], calm))) bad.push(k + " no highlight"); if (count === 4) { await p.screenshot({path:`${out}/same_${n.replace(/ /g, "_")}_${z}.png`}); } }
      ok(count > 2 && !bad.length, `${n} ${z}: ${count} numbers in the text look like their area ${bad.slice(0, 3)}`); await away(p); ok(same(diff(await look(p), calm)), `${n} ${z}: and nothing stays`);
    }
    const e = await p.$("#teach .wn"), k = await e.evaluate(e => e.textContent), at = await p.evaluate(k => Object.keys(D.r3).find(q => lesson.on.includes(q) && q !== k && REG[3][q].l[0][2] * V.s > 12), k), to = await place(p, at); await e.hover(); await sleep(60); await p.mouse.move(...to); await sleep(320); ok(await p.evaluate(a => lesson.hov === a && !document.querySelector(".ref.on"), at), `${n}: from a number straight onto another area: only that one`);
    ok(!p.errs.length, `${n}: no errors ${p.errs}`); await p.close();
  };
  const panel = (page, k, ref) => async () => { // outside of the lesson: an open area whose text names another code
    const n = page.match(/codes-(\w+)/)[1] + " panel", p = await open(page + "?mode=3&view=code"), src = await p.evaluate(() => { openF = openP = true; for (const k of Object.keys(D.r3)) if (REG[3][k].l[0][2] * V.s > 12) { pinned = k; show(k); const e = [...document.querySelectorAll("#info .ref-k")].find(e => REG[3][e.textContent] && e.textContent !== k && REG[3][e.textContent].l[0][2] * V.s > 7 && e.getClientRects().length); if (e) return [k, e.textContent]; } return null; }); ok(!!src, `${n}: a text names another code: ${src}`);
    if (src) { await sleep(300); await p.evaluate(() => { document.querySelector("#lens").style.display = "none"; }); const e = await p.evaluateHandle(k => [...document.querySelectorAll("#info .ref-k")].find(e => e.textContent === k), src[1]), r = await pair(p, src[1], e.asElement()); const d = r && diff(...r); ok(r && same(d), `${n}: ${src[1]} looks the same both ways ${d}`); ok(r && r[0].filter(x => x.startsWith("path|hl|")).length === 2, `${n}: outlined, and ${src[0]} stays outlined`); await p.screenshot({path:`${out}/same_panel.png`}); }
    ok(!p.errs.length, `${n}: no errors ${p.errs}`); await p.close();
  };
  const A = "learnable-phone-codes-argentina.html", V = "learnable-phone-codes-vietnam.html", jobs = [lesson(A, ["38", "22"]), lesson(A, ["34", "37"]), lesson(A, ["29"], true), lesson(V, ["25"]), panel(A), panel(V)];
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(j => j().catch(e => ok(false, "stopped: " + e.message.slice(0, 300)))));
  await br.close(); console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
})();
