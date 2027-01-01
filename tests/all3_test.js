// lesson: 3-digit test over the whole country, all in one round, what was missed is asked once more. node all3_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4]; let f = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) f++; }, z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const run = async (W, w, dark) => {
    const n = `${W} ${w}`, c = await br.createBrowserContext(), p = await c.newPage(), er = []; await require("./keep.js")(p); p.on("pageerror", e => er.push(e.message)); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }]); await p.setViewport({ width: w, height: w < 500 ? 844 : 900 });
    await p.goto(base + `learnable-phone-codes-${W}.html`); await z(300); await p.click("#learn"); await z(400);
    const I = await p.evaluate(() => C.lesson.findIndex(s => s.all === 3)), N = await p.evaluate(() => Object.keys(D.r3).length); const go = async () => { await p.evaluate(i => document.querySelectorAll("[data-go]").item(i).click(), I); await z(600); };
    ok(await p.evaluate(i => !!C.lesson[i - 1].zones && (!!C.lesson[i + 1].trail), I), `${n}: step ${I + 1} comes right after the third digit`); await go();
    const s = await p.evaluate(() => { const L = [...document.querySelectorAll("#view .lab,#view .town")].map(e => e.getBoundingClientRect()); let hit = 0; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (a.left < b.right - 3 && a.right > b.left + 3 && a.top < b.bottom - 5 && a.bottom > b.top + 5) hit++; })); return { mode, road, t: document.querySelector("#tt").innerText, labs: document.querySelectorAll("#view .lab").length, towns: document.querySelectorAll("#view .town").length, hit, b: document.querySelector("#ty").innerText }; });
    ok(s.mode === 3 && !s.road && s.t === `All ${N} together` && s.labs > (w < 500 ? 2 : 20) && s.towns >= 3 && !s.hit && s.b === "Try it", `${n}: whole country, ${JSON.stringify(s)}`); await p.screenshot({ path: `${out}/a3_${W}_${w}.png` });
    const click = async k => { const q = await p.evaluate(k => { const l = REG[3][k].l[0], m = view.getScreenCTM(); return [l[0] * m.a + m.e, l[1] * m.d + m.f]; }, k); await p.mouse.click(...q); await z(15); };
    let rounds = 0, asked = 0, bad = []; const seen = new Set();
    while (rounds < 9) {
      await p.click("#ty"); const on = await p.waitForFunction(() => !!lesson.test, {timeout:4000}).then(() => true, () => false); await z(120); rounds++; if (!on) { ok(false, `${n}: round ${rounds} starts`); break; } if (rounds === 1) { ok(await p.evaluate(() => !document.querySelector("#view .lab") && document.body.classList.contains("quiz")), `${n}: no codes while asking`); await p.screenshot({ path: `${out}/a3_${W}_${w}_try.png` }); }
      let first = rounds === 1;
      for (let i = 0; i < 200; i++) {
        const k = await p.evaluate(() => lesson.test?.key); if (!k) break; asked++;
        if (first) { // one wrong click with the answer out of view
          first = false; await z(500); const o = await p.evaluate(k => Object.keys(D.r3).filter(a => a !== k && REG[3][a].l[0][2] > 9).sort((a, b) => Math.hypot(REG[3][b].l[0][0] - REG[3][k].l[0][0], REG[3][b].l[0][1] - REG[3][k].l[0][1]) - Math.hypot(REG[3][a].l[0][0] - REG[3][k].l[0][0], REG[3][a].l[0][1] - REG[3][k].l[0][1]))[0], k);
          await p.evaluate(o => { const [x, y] = REG[3][o].l[0], s = fitted().s * 5; V = keep({ s, x: map.clientWidth / 2 - x * s, y: map.clientHeight / 2 - y * s }); apply(); }, o); const vis = await p.evaluate(k => panes[0].sees(...REG[3][k].l[0]), k); await click(o); await p.waitForFunction(k => panes[0].sees(...REG[3][k].l[0]), { timeout: 3000 }, k).catch(() => 0); await z(60);
          const r = await p.evaluate(k => ({ sees: panes[0].sees(...REG[3][k].l[0]), tgt: document.querySelector("#view .r.target")?.dataset.k === k, msg: document.querySelector(".tmsg").innerText }), k); ok(!vis && r.sees && r.tgt && r.msg.includes(k), `${n}: a missed answer comes into view: ${r.msg} ${JSON.stringify([vis, r.sees, r.tgt])}`); await p.evaluate(() => fit(undefined, true)); await click(k); if (await p.evaluate(k => lesson.test.key === k && lesson.test.reveal, k)) bad.push(k); continue;
        }
        await click(k); if (await p.evaluate(() => lesson.test?.reveal)) { bad.push(k); await p.evaluate(k => lesson.click(k, { target: view.querySelector(`.r[data-k="${k}"]`), clientX: 0, clientY: 0 }, panes[0]), k); } seen.add(k);
      }
      const e = await p.evaluate(() => ({ t: document.querySelector("#lend .lhead p").innerText.trim(), b: document.querySelector("#tre").innerText, left: store.get("all3", []).length }));
      if (rounds === 1) { ok(asked === N + e.left && e.left > 0 && e.t === `${N - e.left} of ${N} right` && e.b === `Repeat ${e.left}`, `${n}: round 1 asks all ${N}, ${asked} questions: "${e.t}" ${e.b}`); await p.screenshot({ path: `${out}/a3_${W}_${w}_done.png` }); await p.click("#tpause"); await z(200); await p.reload(); await z(300); ok(await p.$eval("#learn", e => e.textContent.includes("(xxx)")) /* on a phone it is only not shown */, "  chapter remembered"); await p.click("#learn"); await z(400); await go(); const q = await p.evaluate(() => [document.querySelector("[data-part='1'] small").innerText, document.querySelector("#ty").innerText]); ok(q[0] === `${parseInt(e.t)} of ${N}` && q[1] === e.b, `  after a reload: ${q}`); }
      else { await p.$eval("#lend", e => Promise.all(e.getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0)))); /* it slides in: only then the cross is where it was measured */ await p.click("#lend .x"); await p.waitForFunction(() => !document.querySelector("#lend"), {timeout:3000}).catch(() => ok(false, `${n}: × closes the result`)); } if (!/^Repeat/.test(e.b)) { ok(rounds === 2 && e.t === `${N} of ${N} right` && e.b === "Again" && !e.left, `${n}: ${rounds} rounds, ${asked} questions, end: "${e.t}"`); break; }
    }
    ok(await p.evaluate(s => Object.keys(D.r3).every(k => s.includes(k)), [...seen]), `${n}: every one of the ${N} codes was asked`); ok(!bad.length, `${n}: every area can be clicked without zooming in ${bad}`); ok(!er.length, `${n} no errors ${er.slice(0, 2)}`); await c.close();
  };
  try { (await Promise.allSettled([run("argentina", 1440, true), run("vietnam", 1440), run("argentina", 390), run("vietnam", 390, true)])).forEach(r => r.status === "rejected" && ok(false, r.reason.stack.slice(0, 500))); } finally { await br.close(); }
  console.log(f ? f + " FAILED" : "ALL PASSED");
})();
