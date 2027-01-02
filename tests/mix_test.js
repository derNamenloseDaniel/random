// Mixed order is never "in order", confetti for a perfect round, what a lesson says after a part. node mix_test.js <puppeteer> <base url> <outdir>
const written = require("./written.js"), pp = require(process.argv[2]), base = process.argv[3], z = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const open = async (f, still, day = "2026-06-15T12:00") => { const p = await (await br.createBrowserContext()).newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); await p.evaluateOnNewDocument((s, day) => { window.LEARN_DAY = day; const m = matchMedia; window.matchMedia = q => /reduced-motion/.test(q) ? {matches:s, addEventListener() {}} : m(q); }, !!still, day); await p.setViewport({width:1366, height:900}); await p.goto(base + f); await z(400); return p; };
  const party = p => p.evaluate(() => { const c = document.querySelector("#confetti"); return c ? getComputedStyle(c).pointerEvents + " " + (c.getBoundingClientRect().width >= document.documentElement.clientWidth) : ""; });
  const quiz = (p, miss) => p.evaluate(miss => { if (miss) answer(null); let n = 0; while (live() && n++ < 900) { answer(Q.key); if (live() && (Q.reveal || Q.ok)) { clearTimeout(wait); ask(); } } }, miss);
  await Promise.all([
    /* fireworks on December 31 and January 1 only, from the first to the last minute, together with the pin */
    ...[["2026-12-30T23:59", 0], ["2026-12-31T00:01", 1], ["2027-01-01T23:58", 1], ["2027-01-02T00:01", 0]].map(async ([day, on]) => {
      const p = await open("learnable-states-germany.html", false, day), r = await p.evaluate(async () => { const c = CanvasRenderingContext2D.prototype, n = {lines:0, papers:0}, a = c.lineTo, b = c.fillRect; c.lineTo = function () { if (this.canvas.id === "confetti") n.lines++; return a.apply(this, arguments); }; c.fillRect = function () { if (this.canvas.id === "confetti") n.papers++; return b.apply(this, arguments); };
        let slow = 0; const go = async size => { confetti(size); const was = performance.now(); let last = was; while (document.querySelector("#confetti") && last - was < 6000) await new Promise(r => requestAnimationFrame(() => { const x = performance.now(); slow = Math.max(slow, x - last); last = x; r(); })); return Math.round(last - was); }; const small = await go(.35), big = await go(1.5); return {...n, small, big, slow:Math.round(slow), gone:!document.querySelector("#confetti"), pin:document.querySelector("img.logo, img.head")?.getAttribute("src")}; });
      ok(on ? r.lines > 100 && !r.papers && /newyear/.test(r.pin) : !r.lines && r.papers > 100 && !/newyear/.test(r.pin), `${day}: ${on ? "fireworks" : "confetti"}: ${JSON.stringify(r)}`); ok(r.gone && r.big < 4500, `${day}: gone after ${r.small} and ${r.big} ms`); ok(!p.er.length, `${day}: no errors ${p.er}`); await p.close();
    }),
    (async () => {
      const p = await open("learnable-phone-codes-argentina.html?mode=3"), r = await p.evaluate(() => {
        const o = [], key = a => a.join(), last = {};
        for (const n of [2, 3, 4]) for (let i = 0; i < 300; i++) { const l = ["1", "2", "3", "4"].slice(0, n), row = n === 4 ? ["3", "1", "4", "2"] : l, k = key(mixUp(l, row, "t" + n)); if (k === key(row) || k === key(l)) o.push(n + " in order"); if (n > 2 && k === last[n]) o.push(n + " the same again"); if (k.split(",").sort().join() !== key(l)) o.push(n + " lost one"); last[n] = k; }
        return [o.slice(0, 5).join(), mixUp(["9"], ["9"], "x").join(), mixUp([], [], "y").length].join("|"); });
      ok(r === "|9|0", "mixed: never in order, not twice the same, nothing lost: " + r);
      ok(await p.evaluate(() => { fillSets("24"); const o = []; for (let i = 0; i < 12; i++) { begin(); o.push([Q.key, ...Q.queue].join() !== inOrder(Q.keys).join()); } return o.every(Boolean); }), "a quiz with two codes is never in order");
      await p.evaluate(() => { fillSets("35"); begin(); }); await quiz(p); ok(await party(p) === "none true", "perfect round: confetti over the whole screen, clicks go through"); await z(3200); ok(await party(p) === "", "it is gone after a moment");
      await p.evaluate(() => begin()); await quiz(p, true); ok(await party(p) === "", "none after a mistake"); ok(!p.er.length, "no errors " + p.er);
    })(),
    (async () => {
      const p = await open("learnable-states-usa.html"); await p.evaluate(() => { begin(); window.seen = false; const c = confetti; window.confetti = () => { c(); seen = !!document.querySelector("#confetti"); }; }); await quiz(p); ok(await p.evaluate(() => seen), "USA: confetti, too"); // it lasts two seconds, a slow computer looks too late
      const q = await open("learnable-states-usa.html", true); await q.evaluate(() => begin()); await quiz(q); ok(await party(q) === "", "none if animations are switched off"); ok(!p.er.length && !q.er.length, "no errors " + p.er + q.er);
    })(),
    (async () => {
      const p = await open("learnable-phone-codes-argentina.html?mode=3"), hit = () => p.evaluate(() => lesson.click(lesson.test.key, {target:view.querySelector(`.r[data-k="${lesson.test.key}"]`), detail:1, clientX:0, clientY:0, pointerType:"mouse"}, panes[0]));
      const all = async () => { for (let i = 0; i < 60 && await p.evaluate(() => !!lesson.test); i++) await hit(); await z(120); }, seen = () => p.evaluate(() => [...view.querySelectorAll(".route.back")].filter(e => getComputedStyle(e).visibility === "visible").length);
      await p.evaluate(() => { document.querySelector("#learn").click(); document.querySelectorAll("#teach [data-go]")[C.lesson.findIndex(s => s.zones)].click(); document.querySelector("[data-zone='29']").click(); }); await z(200);
      for (let n = 0; n < await p.evaluate(() => FAM[29].steps.length); n++) {
        await p.evaluate(n => document.querySelector(`[data-bite="${n}"]`).click(), n); await z(80); const a = await p.evaluate(() => [document.querySelector("#teach .pat")?.getAttribute("aria-checked"), !!document.querySelector("#teach .sim"), document.querySelector("#teach .say .wt")?.checkVisibility() ?? true].join()), off = await seen();
        await p.evaluate(() => document.querySelector("#teach .pat").click()); let on = 0; for (let i = 0; i < 30 && !on; i++) { await z(60); on = await seen(); } ok(a === "false,true,true" && !off && on > 0, `29, step ${n + 1}: both switches, the lines are off at first: ${a} ${off} ${on}`); }
      await p.evaluate(() => document.querySelector("[data-half='0']").click()); let marks = 0, wrong = 0;
      for (let i = 0; i < 60 && await p.evaluate(() => !!lesson.test); i++) { await hit(); const s = await p.evaluate(() => { const t = lesson.test; if (!t) return null; const left = [t.ask, ...t.queue].map(q => q.replace(/^=(...).*/, "$1")); return [t.once.size, view.querySelectorAll(".once").length, [...t.once].every(k => left.includes(k))]; }); if (s) { marks = Math.max(marks, s[0]); if (s[0] !== s[1] || !s[2]) wrong++; } }
      ok(marks > 0 && !wrong, `right once and asked again: a green border, up to ${marks}`); await z(100);
      await p.evaluate(() => document.querySelector("[data-half='2']").click()); await all(); const say = await p.evaluate(() => [document.querySelector("#tgo")?.closest(".lway").querySelector("b").innerText, document.querySelector("#tre").innerText, document.activeElement.id, document.querySelector("#teach .twice .go") ? "two" : "one"].join("|"));
      ok(say === "Now mixed|Again|tgo|one", "after a perfect first part: " + say); await p.evaluate(() => document.querySelector("#tgo").click()); ok(await p.evaluate(() => lesson.test.stage) === 2, "the button starts the mixed part"); await all(); await p.evaluate(() => document.querySelector("#tgo").click()); ok(await written(p) === 10, "then the written part, all ten"); await z(120);
      ok(await p.evaluate(() => [...document.querySelectorAll(".twice small")].every(e => /10 of 10/.test(e.innerText))), "all three parts count"); ok(!p.er.length, "no errors " + p.er);
    })(),
  ]);
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
