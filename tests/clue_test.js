// The pages with regional clues (layer option `clues`, see learn/QUIZ.md): areas and their clues, clues and their areas, the picker, a whole quiz.
// node clue_test.js <puppeteer> <base url ending in /geoguessr/> <outdir> <page.html ...>, page.html@layer for a page with several layers
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], PAGES = process.argv.slice(5), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, W = ""; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + W + ": " + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const rest = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const labels = p => p.evaluate(() => { // none leaves the map, none is on top of another one
    const m = map.getBoundingClientRect(), bad = [], a = [...main.over.querySelectorAll("text")].filter(e => getComputedStyle(e).visibility !== "hidden" && e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), d = r.height * .2; return {t:e.textContent, p:e.parentNode, b:[r.left + 1, r.top + d, r.right - 1, r.bottom - d]}; });
    for (const [i, x] of a.entries()) { if (x.b[0] < m.left - 1 || x.b[1] < m.top - 1 || x.b[2] > m.right + 1 || x.b[3] > m.bottom + 1) bad.push(x.t + " leaves the map"); for (const y of a.slice(i + 1)) if (x.p !== y.p && x.b[0] < y.b[2] && x.b[2] > y.b[0] && x.b[1] < y.b[3] && x.b[3] > y.b[1]) bad.push(x.t + " on " + y.t); }
    return {n:a.length, bad:bad.slice(0, 5)}; });
  const spot = (p, ks) => p.evaluate(ks => { const r = map.getBoundingClientRect(); for (const k of ks) for (const [x, y] of I[k].l) { const u = x * V.s + V.x + r.left, v = y * V.s + V.y + r.top, e = document.elementFromPoint(u, v); if (e && map.contains(e) && under({clientX:u, clientY:v, target:e, pointerType:"mouse"}) === k) return [u, v, k]; } return null; }, ks);
  async function run(arg, w, h) {
    const [page, layer] = arg.split("@"); W = `${page.slice(10, -5)}${layer ? " " + layer : ""} ${w}`; const touch = w < 821, ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs = []; await require("./keep.js")(p);
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text())); p.on("requestfailed", r => errs.push("failed " + r.url()));
    await p.setViewport({width:w, height:h, isMobile:touch, hasTouch:touch}); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]); await p.goto(base + page); await sleep(300); if (layer) { await p.evaluate(l => setLayer(l), layer); await rest(p); }
    const press = async at => { if (touch) await p.touchscreen.tap(at[0], at[1]); else await p.mouse.click(at[0], at[1]); await rest(p); }, shot = n => p.screenshot({path:`${out}/${page.slice(10, -5)}${layer ? "_" + layer : ""}_${w}_${n}.png`});
    const c = await p.evaluate(() => { const ks = Object.keys(I).filter(k => I[k].on); return {clues:ks.filter(k => !I[k].two), pairs:ks.filter(k => I[k].two), areas:KS, none:KS.filter(k => !cluesAt(k).length)}; }); ok(c.clues.length > (layer ? 10 : 20) && c.areas.length > (layer ? 10 : 20) && !c.areas.some(k => c.clues.includes(k)), `${c.clues.length} clues, ${c.pairs.length} pairs, ${c.areas.length} areas, without a clue: ${c.none.join(" ") || "none"}`);
    let l = await labels(p); ok(l.n > (layer ? w < 821 ? 3 : 5 : 8) && !l.bad.length, `${l.n} names, none overlaps ${l.bad}`);
    // an area: a click shows its clues, a clue in the list lights up where it is found and opens with a click
    const full = await p.evaluate(() => { const most = Math.min(3, Math.max(...KS.map(k => cluesAt(k).length))); return KS.filter(k => cluesAt(k).length >= most && I[k].l[0][2] > 8); }), at = await spot(p, full); ok(!!at, "an area can be clicked"); await press(at); await sleep(80);
    const a = await p.evaluate(k => ({t:document.querySelector("#info strong").textContent === I[k].n, rows:[...document.querySelectorAll("#info [data-clue]")].map(e => e.dataset.clue), want:cluesAt(k)}), at[2]); ok(a.t && a.want.every(k => a.rows.includes(k)), `${at[2]}: ${a.rows.length} clues in the list`); await shot("area");
    if (!touch) { await p.hover("#info [data-clue]"); ok(await p.evaluate(() => document.querySelectorAll(".peek").length === 2), "pointing at a clue marks its areas"); }
    await p.$eval("#info [data-clue]", e => e.click()); await rest(p); ok(await p.evaluate(k => pinned === k && [...only()].join() === I[k].on.join(), a.rows[0]), `click opens the clue ${a.rows[0]}, only its areas have a color`);
    // every clue and every area: the panel names all of it, pictures load, nothing sticks out
    const bad = await p.evaluate(async () => { const o = [], box = document.querySelector("#info");
      for (const k of Object.keys(I).filter(k => I[k].on || cluesAt(k).length)) { show(k); const t = box.innerText; if (I[k].on && !I[k].two && !I[k].on.every(a => t.includes(I[a].n))) o.push(k + ": an area is missing"); if (/undefined|null|NaN/.test(t)) o.push(k + ": " + t.slice(0, 60));
        for (const e of box.querySelectorAll("img")) { e.loading = "eager"; if (!await e.decode().then(() => e.naturalWidth > 50 || /svg/.test(e.src), () => false)) o.push(k + ": picture " + e.getAttribute("src")); } if (box.scrollWidth > box.clientWidth + 1) o.push(k + ": too wide"); }
      show(null); pin(null); return o; }); ok(!bad.length, "every clue names its areas and has its pictures " + bad.slice(0, 5));
    // search: a clue and an area by name
    for (const k of [c.clues[3], c.areas[4], c.pairs[0]].filter(Boolean)) { const n = await p.evaluate(k => I[k].n, k); await p.$eval("#find", (e, t) => { e.value = t; e.dispatchEvent(new Event("input")); }, n); await rest(p); ok(await p.evaluate(k => found.some(f => f === k || f.f === k || keyOf(f.f) === k) || shown === k || pinned === k || document.querySelector("#info strong")?.textContent === I[k].n, k), `search finds "${n}"`); await p.$eval("#find", e => { e.value = ""; e.dispatchEvent(new Event("input")); }); await rest(p); }
    // picker: the kinds of clues, not the parts of the country
    await p.evaluate(() => { pin(null); document.querySelector("#go").click(); }); await rest(p); const sets = await p.$$eval("[data-set]", e => e.map(x => [x.dataset.set, x.innerText.replace(/\s+/g, " ")])), kinds = await p.evaluate(() => Object.keys(L.groups).filter(g => Object.values(I).filter(v => v.g === g && !v.skip).length > 2)), few = await p.evaluate(() => Object.keys(L.groups).filter(g => Object.values(I).filter(v => v.g === g && !v.skip).length > 1));
    ok(kinds.every(g => sets.some(s => s[0] === g)) && sets.every(s => few.includes(s[0]) || ["all", "due", "short"].includes(s[0])), "sets: " + sets.map(s => s[0])); await shot("picker"); await p.evaluate(() => picker.close()); await rest(p);
    // all clues once: nothing gives the answer away, any of its areas is right
    await p.evaluate(() => begin(all())); await rest(p); let n = 0, first = true, clicks = 0; const wrong = [];
    for (; n < 200 && await p.evaluate(() => live()); n++) {
      const q = await p.evaluate(async () => { const t = ["#num", "#msg", "#hint"].map(s => document.querySelector(s)?.innerText || "").join(" ").replace(/Photo: [^\n]*/g, "").replace(/✓[^\n]*/, ""), im = [...document.querySelectorAll("#num img")], names = Q.right.flatMap(a => [I[a].n, I[a].a]).filter(x => x?.length > 3);
        const o = {k:Q.key, two:!!I[Q.key].two, pics:im.length, loaded:(await Promise.all(im.map(e => e.decode().then(() => true, () => false)))).every(Boolean), says:names.filter(x => t.includes(x)), on:[...document.querySelectorAll("#view text, .over text")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").length, hints:Q.hints.map(h => h.t).filter(t => !t.startsWith("it is in this part")).filter(h => names.some(x => h.includes(x))), right:[...Q.right], same:Q.right.join() === I[Q.key].on.join()}; return o; });
      if (!q.pics || q.two && q.pics !== 2 || !q.loaded || q.says.length || q.hints.length || !q.same) wrong.push(JSON.stringify(q));
      if (first) { first = false; await shot("quiz"); const no = await spot(p, await p.evaluate(() => KS.filter(k => !Q.right.includes(k) && !alsoIn(Q.key, k)))); ok(!!no, "a wrong area can be clicked"); await press(no); await sleep(60);
        const r = await p.evaluate(() => ({reveal:Q.reveal, t:new Set([...view.querySelectorAll(".target")].map(e => e.dataset.k || e)).size, n:Q.right.length, msg:document.querySelector("#msg").innerText, back:Q.queue.includes(Q.f)})); ok(r.reveal && r.t === r.n && r.back && /Click (a|the) yellow/.test(r.msg), `wrong: "${r.msg.slice(0, 110)}", ${r.t} marked`); await shot("wrong"); await p.evaluate(() => answer(Q.right[0])); await rest(p); continue; }
      const to = clicks < 6 && await spot(p, q.right); if (to) { clicks++; await sleep(touch ? 0 : 30); await p.evaluate(k => answer(k), to[2]); } else await p.evaluate(() => answer(Q.right.at(-1))); await rest(p);
    }
    ok(!wrong.length && n > c.clues.length && n < 200, `${n} questions, each with its pictures and without the answer ${wrong.slice(0, 3)}`); await sleep(80); await shot("result");
    ok(await p.evaluate(() => all().filter(f => RIGHT.find?.[f] || Object.values(RIGHT).some(r => r[f])).length >= all().length - 1), "the clues are saved, not the areas"); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page fits"); ok(!errs.length, "no errors " + errs.slice(0, 3)); await ctx.close();
  }
  for (const page of PAGES) for (const [w, h] of [[1280, 860], [390, 844]]) try { await run(page, w, h); } catch (e) { ok(false, "stopped: " + e.stack.slice(0, 400)); }
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
