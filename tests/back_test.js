// "Teach me": Back during an exercise ends the exercise, the slide stays. Only the next click goes to the slide before.
const pp = require(process.argv[2]), b = process.argv[3], only = process.argv[5], pages = only ? only.split(",") : ["phone-codes-russia", "phone-codes-argentina", "phone-codes-vietnam", "provinces-peru", "highways-norway", "poles-india"];
(async () => {
  const br = await pp.launch(require("./browser.js")); let fails = 0; const ok = (c, m, x = "") => { if (!c) fails++; console.log(c ? "ok  " : "FAIL", m, c ? "" : JSON.stringify(x)); }, sleep = n => new Promise(r => setTimeout(r, n)), jobs = pages.flatMap(g => [[g, 1440, 860], [g, 390, 800]]);
  await Promise.all([1, 2, 3].map(async () => { while (jobs.length) {
    const [g, w, h] = jobs.shift(), n = `${g} ${w}`, c = await br.createBrowserContext(), p = await c.newPage(); p.on("pageerror", e => ok(false, n, e.message)); await p.setViewport({width:w, height:h}); await p.goto(b + `learnable-${g}.html`); await sleep(600);
    const see = () => p.evaluate(() => { const q = s => document.querySelector(s), v = q(".tdots .is"); return {at:v && [...document.querySelectorAll(".tdots button")].indexOf(v), t:q("#tt")?.innerText, test:!!lesson?.test, quiz:document.body.classList.contains("quiz"), asking:q("#teach").classList.contains("asking"), ty:q("#ty") ? !q("#ty").hidden : null}; }), press = s => p.evaluate(s => document.querySelector(s).click(), s);
    await press("#learn"); await sleep(250); const count = await p.evaluate(() => C.lesson.length); let seen = 0;
    for (let i = 1; i < count && seen < 6; i++) {
      await p.evaluate(i => document.querySelectorAll(".tdots button")[i].click(), i); await sleep(120); const a = await see(); if (!a.ty) continue; seen++; await press("#ty"); await sleep(120); const on = await see(); if (!on.test) { ok(false, `${n} slide ${i + 1}: exercise starts`, on); continue; }
      await press("#tb"); await sleep(120); const e = await see(); ok(!e.test && !e.quiz && !e.asking && e.ty && e.at === a.at && e.t === a.t, `${n} slide ${i + 1}: Back ends the exercise, the slide stays`, [a, e]);
      const steps = await p.evaluate(() => !!document.querySelector("[data-bite],[data-trail]")); if (steps) continue; await press("#tb"); await sleep(120); const l = await see(); ok(l.at === a.at - 1, `${n} slide ${i + 1}: the next click goes back`, [a, l]);
    }
    ok(seen > 2, `${n}: ${seen} exercises`); await c.close();
  } }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
