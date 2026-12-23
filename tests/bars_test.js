// "Choose a quiz": every button shows how much of the quizzes behind it is right, code map and road map have their own score. node bars_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  async function open(page, o = {}) {
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); await p.setViewport({width:o.w || 1366, height:o.h || 860});
    if (o.store) await p.evaluateOnNewDocument(s => { try { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); } catch {} }, o.store); await p.goto(base + page); await sleep(300); return p;
  }
  const see = p => p.evaluate(() => { if (!picking()) picker.open(); const o = {}; for (const l of document.querySelectorAll("#pick .pseg label")) { const b = l.querySelector(".pbar"), i = l.querySelector("input"); o[i.name + ":" + (i.value || "-")] = [/(\d+) of (\d+) right/.exec(l.title).slice(1).join("/"), b ? parseInt(b.style.getPropertyValue("--w")) : 0, !!l.querySelector(".full")].join(" "); } o.all = document.querySelector('[data-set="all"] .pbar') ? parseInt(document.querySelector('[data-set="all"] .pbar').style.getPropertyValue("--w")) : 0; return o; });
  const pick = (p, n, v) => p.evaluate((n, v) => { if (!picking()) picker.open(); document.querySelector(`#pick input[name=${n}][value="${v}"]`).click(); }, n, v);
  const play = (p, miss = 0) => p.evaluate(m => { if (!picking()) picker.open(); document.querySelector('[data-set="all"] input').click(); document.querySelector("#pgo").click(); let n = 0; while (live()) { if (n++ < m) answer(null); answer(Q.key); if (live() && Q.ok) { clearTimeout(wait); ask(); } } stop(); }, miss);
  const pct = (a, b) => a ? Math.max(3, Math.floor(a / b * 100)) : 0, is = (a, b) => `${a}/${b} ${pct(a, b)} ${a === b}`;
  const jobs = [
    ...[["learnable-phone-codes-argentina.html?mode=2&view=code", 13], ["learnable-phone-codes-brazil.html?mode=1&view=code", 9]].map(([f, n]) => async () => {
      const p = await open(f), t = f.slice(22, 31); let s = await see(p); ok(Object.values(s).every(v => v === 0 || / 0 false$/.test(v)) && s["order:-"] === is(0, 2 * n), `${t}: nothing done, no bars ${J(s)}`); const hs = () => p.evaluate(() => [...document.querySelectorAll("#pick .pseg label")].map(e => { const r = e.getBoundingClientRect(); return [r.top, r.left, r.width, r.height].map(Math.round).join(); }).join(" ")), h0 = await hs();
      await play(p); s = await see(p); ok(s["order:-"] === is(n, 2 * n) && s["order:1"] === is(0, 2 * n) && s["map:-"] === is(n, n) && s["map:1"] === is(0, n) && s.all === 100, `${t}: mixed on the code map done, half of mixed ${J(s)}`); ok(await hs() === h0, t + ": the buttons stay where they were");
      await pick(p, "map", "1"); s = await see(p); ok(s.all === 0 && s["map:-"] === is(n, n), `${t}: the road map starts on its own ${J(s)}`); await play(p, 1); s = await see(p); ok(s["map:1"] === is(n - 1, n) && s["order:-"] === is(2 * n - 1, 2 * n) && s["map:-"] === is(n, n), `${t}: road map with one mistake ${J(s)}`); await play(p); s = await see(p); ok(s["order:-"] === is(2 * n, 2 * n), `${t}: both maps, mixed is complete`); await p.screenshot({path:`${out}/bars_${t}.png`});
      await pick(p, "order", "1"); s = await see(p); ok(s["map:-"] === is(0, n) && s["map:1"] === is(0, n) && s["order:-"] === is(2 * n, 2 * n) && !s.all, `${t}: in order, the maps count only that ${J(s)}`); await pick(p, "map", ""); await play(p); s = await see(p); ok(s["order:1"] === is(n, 2 * n) && s["map:-"] === is(n, n), `${t}: in order on the code map`);
      await p.reload(); await sleep(300); const q = await see(p); ok(J(q) === J(s), t + ": saved"); ok(!p.errs.length, t + " no errors " + p.errs); await p.close();
    }),
    async () => { // before, both maps shared one score
      const mixed = Object.fromEntries("11 22 23 24 26 28 29 33 34 35 36 37 38".split(" ").map(k => [k, 1])), set = {store:"arcodes", mode:2, set:"all", road:1, n:13, c:1, np:1, at:1, p:1, best:13};
      let p = await open("learnable-phone-codes-argentina.html?mode=2", {store:{"arcodes.right":{mixed, order:{}}}}), s = await see(p); ok(s["map:-"] === is(13, 13) && s["map:1"] === is(0, 13), "old score belongs to the code map " + J(s)); await p.close();
      p = await open("learnable-phone-codes-argentina.html?mode=2", {store:{"arcodes.right":{mixed, order:{}}, "learn.sets":{"arcodes|2.all.road":set}}}); s = await see(p); ok(s["map:1"] === is(13, 13) && s["order:-"] === is(26, 26), "a perfect road map round of the history is taken over " + J(s)); await p.close();
      p = await open("learnable-phone-codes-brazil.html?mode=1", {store:{"brcodes.right":{mixed:{}, order:{}}, "learn.sets":{"brcodes|1.all.road":{...set, store:"brcodes", mode:"1", n:9}}}}); s = await see(p); ok(s["map:1"] === is(9, 9), "Brazil too " + J(s)); await p.close();
    },
    async () => { // a lesson on the real map counts for both
      const p = await open("learnable-phone-codes-argentina.html?mode=3"); await p.evaluate(() => { document.querySelector("#learn").click(); document.querySelectorAll("#teach [data-go]")[C.lesson.findIndex(s => s.zones)].click(); document.querySelector("#ty").click(); if (!road) lesson.flip(); for (let i = 0; i < 60 && lesson.test; i++) lesson.click(lesson.test.key, {target:view.querySelector(`.r[data-k="${lesson.test.key}"]`), detail:1, clientX:0, clientY:0, pointerType:"mouse"}, panes[0]); document.querySelector("#tx").click(); }); await sleep(150);
      const r = await p.evaluate(() => { const ks = Object.keys(D.r3).filter(k => k.startsWith("22")); return [ks.length, rightOf(ks, true), rightOf(ks, true, true), rightOf(ks), rightOf(ks, false, true)]; }); ok(r[1] === r[0] && r[2] === r[0] && !r[3] && !r[4], "lesson on the road map, in order: " + r); ok(!p.errs.length, "no errors " + p.errs); await p.close();
    },
    async () => { // no road map: only the order. Several types: each stands for its own quizzes
      let p = await open("learnable-states-usa.html"), s = await see(p); ok(!("map:-" in s) && /\/50 /.test(s["order:-"] || ""), "states: no map choice " + J(s)); await play(p); s = await see(p); ok(s["order:-"] === is(50, 50) && s["order:1"] === is(0, 50), "states: mixed done " + J(s)); await p.close();
      p = await open("learnable-highways-usa.html"); s = await see(p); const n = +s["type:find"].split(/[/ ]/)[1]; ok("type:name" in s && n === 2 * +s["order:-"].split(/[/ ]/)[1], "highways: Find it stands for mixed and in order " + J(s)); await play(p); s = await see(p); ok(s["type:find"] === is(n / 2, n) && s["order:-"] === is(n / 2, n / 2) && / 0 false/.test(s["type:name"]), "highways: half of Find it " + J(s)); await p.screenshot({path:out + "/bars_types.png"}); ok(!p.errs.length, "no errors " + p.errs); await p.close();
    },
    async () => { // phones: a complete button still fits in one line
      const mixed = Object.fromEntries("11 22 23 24 26 28 29 33 34 35 36 37 38".split(" ").map(k => [k, 1])), all = {mixed, order:mixed, "mixed.road":mixed, "order.road":mixed};
      for (const w of [390, 360, 320]) { const p = await open("learnable-phone-codes-argentina.html?mode=2", {w, h:740, store:{"arcodes.right":all}}); const s = await see(p), l = await p.evaluate(() => [...document.querySelectorAll("#pick .pseg label")].map(e => [e.scrollWidth <= e.clientWidth + 1, e.getBoundingClientRect().height, e.querySelector("span").getClientRects().length])); ok(l.every(x => x[0] && x[1] < 46) && s["order:1"] === is(26, 26), `${w}: ${J(l)}`); await p.screenshot({path:`${out}/bars_${w}.png`}); await p.close(); }
    }];
  await Promise.all(jobs.map(j => j().catch(e => { fails++; console.log("FAIL run", e.message); }))); await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
