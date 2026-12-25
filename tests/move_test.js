// The map can be moved a bit to every side while the whole country is in view, and it never gets lost. Tiny areas far away (layer option `beside`) have a label that can be clicked.
const pp = require(process.argv[2]), b = process.argv[3], only = process.argv[5];
const pages = only ? only.split(",") : ["phone-codes-russia", "phone-codes-argentina", "provinces-vietnam", "highways-usa"];
(async () => {
  const br = await pp.launch(require("./browser.js")); let fails = 0; const ok = (c, m, x = "") => { if (!c) fails++; console.log(c ? "ok  " : "FAIL", m, c ? "" : x); }, sleep = n => new Promise(r => setTimeout(r, n));
  for (const g of pages) for (const [w, h] of [[1440, 860], [390, 800]]) {
    const p = await br.newPage(); p.on("pageerror", e => ok(false, g, e.message)); await p.setViewport({width:w, height:h}); await p.goto(b + `learnable-${g}.html`); await sleep(900);
    const m = await p.evaluate(() => { const r = document.querySelector("#map").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), at = () => p.evaluate(() => [V.x, V.y, V.s]);
    for (const [n, dx, dy] of [["right", 1, 0], ["left", -1, 0], ["down", 0, 1], ["up", 0, -1]]) {
      await p.evaluate(() => fit(undefined, true)); await sleep(150); const a = await at(), x = m[0] + m[2] / 2, y = m[1] + m[3] / 2, far = [m[2] * .15, m[3] * .15];
      await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx * far[0], y + dy * far[1], {steps:6}); await p.mouse.up(); await sleep(250); const c = await at(), got = dx ? (c[0] - a[0]) * dx / far[0] : (c[1] - a[1]) * dy / far[1];
      ok(got > .9, `${g} ${w}: the map moves ${n}`, got.toFixed(2));
    }
    const lost = await p.evaluate(() => { V = keep({s:V.s, x:99999, y:99999}); const f = typeof VIEW !== "undefined" ? VIEW : D.fit; return f[0] * V.s + V.x < map.clientWidth * .9 && f[1] * V.s + V.y < map.clientHeight * .9; }); ok(lost, `${g} ${w}: the country stays in view`);
    if (g === "phone-codes-russia") for (const [l, k] of [["2", "40"], ["3", "401"]]) {
      const q = await p.evaluate((l, k) => { setLayer(l); fit(undefined, true); paint(); const c = main.beside.find(c => c[0] === k), r = map.getBoundingClientRect(); return c && [r.left + (c[1][0] + c[1][2]) / 2, r.top + (c[1][1] + c[1][3]) / 2]; }, l, k); ok(q, `${k} has a label ${w}`); if (!q) continue;
      await sleep(300); await p.mouse.click(...q); await sleep(300); ok(await p.evaluate(k => pinned === k, k), `${k} opens with a click on its label ${w}`, await p.evaluate(() => pinned)); await p.evaluate(() => pin(null));
    }
    await p.close();
  }
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
