// Every separate part of every area needs a city inside it once the part is a fair size on screen. node mark_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4]; const sleep = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
  async function run(W, w, h) {
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.setViewport({ width: w, height: h });
    await p.goto(base + `learnable-phone-codes-${W}.html?mode=2&view=code`); await sleep(300);
    // zooms to each part so that its inner circle has a radius of px pixels, then lists the parts without a readable city inside
    const audit = (px) => p.evaluate(px => { const miss = [], R = REG[mode]; let n = 0; const was = { ...V };
      for (const k in R) R[k].l.forEach(([x, y, r], i) => { if (r < 3) return; n++; const s = Math.max(fitted().s, px / r), W = map.clientWidth, H = map.clientHeight; V = keep({ s, x: W * .42 - x * s, y: H / 2 - y * s }); apply();
        const path = view.querySelector(`.r[data-k="${k}"]`), dots = [...view.querySelectorAll("circle.dot,circle.b-dot")].map(e => [+e.getAttribute("cx"), +e.getAttribute("cy")]);
        const own = dots.filter(([a, b]) => { return partOf(k, a, b) === i && [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([u, v]) => path.isPointInFill(new DOMPoint(a + u, b + v))); });
        if (!own.length) miss.push(`${k}#${i + 1}`); });
      V = was; apply(); return { n, miss }; }, px);
    const t = async (name, px = 42) => { const a = await audit(px); ok(!a.miss.length, `${W} ${w} ${name}: ${a.n - a.miss.length} of ${a.n} parts have a city${a.miss.length ? ", missing " + a.miss.join(" ") : ""}`); };
    await t("normal map"); await p.evaluate(() => setRoad(true)); await t("road map"); await p.evaluate(() => { setRoad(false); begin(); }); await sleep(100); await t("quiz"); ok(await p.evaluate(() => !document.querySelector("#view .lab")), `${W} ${w} quiz: still no codes`); await p.screenshot({ path: `${out}/mk_${W}_${w}_quiz.png` });
    await p.evaluate(() => { setRoad(true); }); await sleep(60); await t("road quiz"); await p.evaluate(() => { stop(); setRoad(false); });
    const i = await p.evaluate(() => C.lesson.findIndex(s => s.all)); await p.click("#learn"); await sleep(100); await p.evaluate(i => document.querySelectorAll("[data-go]").item(i).click(), i); await sleep(500); await t("lesson, all areas"); await p.click("#ty"); await sleep(80); await t("lesson, exercise");
    if (W === "argentina") { await sleep(700); await p.evaluate(() => { const s = 3.6; V = keep({ s, x: 560 - 225 * s, y: 420 - 292 * s }); apply(); }); await p.screenshot({ path: `${out}/mk_${w}_33.png` }); }
    ok(!errs.length, `${W} ${w} no errors ${errs.slice(0, 2)}`); await ctx.close();
  }
  try { (await Promise.allSettled([run("argentina", 1440, 900), run("vietnam", 1440, 900), run("argentina", 390, 844), run("vietnam", 390, 844)])).forEach(r => r.status === "rejected" && ok(false, r.reason.stack.slice(0, 400))); } finally { await br.close(); }
  console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
