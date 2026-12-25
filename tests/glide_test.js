// Zooming and moving on a phone: while the fingers move, only the finished picture moves. The map is drawn once they rest, exactly where it was left.
const fs = require("fs"), path = require("path"), pp = require(process.argv[2]), b = process.argv[3], only = process.argv[5];
const pages = only ? only.split(",") : fs.readdirSync(path.join(__dirname, "..", "geoguessr")).filter(f => /^learnable-(?!overview)/.test(f)).map(f => f.slice(10, -5));
(async () => {
  let fails = 0, next = 0; const ok = (c, t) => { if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + t); }, sleep = t => new Promise(r => setTimeout(r, t)), br = await pp.launch(require("./browser.js"));
  await Promise.all([...Array(4)].map(async () => { while (next < pages.length) {
    const g = pages[next++], c = await br.createBrowserContext(), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.evaluateOnNewDocument(() => { try { localStorage.setItem("learn.tip", "1"); } catch {} });
    await p.setViewport({width:390, height:844, isMobile:true, hasTouch:true}); await p.goto(b + `learnable-${g}.html`); await sleep(500); const s = await p.createCDPSession();
    const [x, y, h] = await p.evaluate(() => { window.redraws = 0; new MutationObserver(l => redraws += l.length).observe(view, {attributes:true, attributeFilter:["transform"]}); const r = map.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; });
    const touch = (type, pts) => s.send("Input.dispatchTouchEvent", {type, touchPoints:pts.map(([a, c], id) => ({x:x + a, y:y + c, id}))}), see = () => p.evaluate(() => ({n:redraws, s:V.s, moving:document.querySelector("#film").style.transform !== "", at:(m => [m.a, m.e, m.f])(view.getCTM ? view.transform.baseVal.consolidate().matrix : {}), V:[V.s, V.x, V.y], wide:document.documentElement.scrollWidth <= innerWidth}));
    const a = await see(); await touch("touchStart", [[-50, 0], [50, 0]]); for (let i = 1; i <= 12; i++) await touch("touchMove", [[-50 - 6 * i, 0], [50 + 6 * i, 0]]); const m = await see(); await touch("touchEnd", []); await sleep(350); const e = await see(), same = q => q.at.every((v, i) => Math.abs(v - q.V[i]) < .02 + Math.abs(v) * 1e-4);
    ok(h > 300 && e.wide, `${g}: the map is ${Math.round(h)} px high`); ok(m.s > a.s * 1.8 && m.moving && m.n === a.n, `${g}: two fingers: ${(m.s / a.s).toFixed(1)} times as big, drawn ${m.n - a.n} times on the way`); ok(e.s >= m.s && !e.moving && same(e) && e.n - m.n <= 2, `${g}: then drawn where it was left (${e.n - m.n})`);
    await touch("touchStart", [[0, 0]]); for (let i = 1; i <= 8; i++) await touch("touchMove", [[-9 * i, 5 * i]]); const d = await see(); await touch("touchEnd", []); await sleep(350); const f = await see(); ok(d.n === e.n && d.moving && Math.abs(d.V[1] - e.V[1]) + Math.abs(d.V[2] - e.V[2]) > 20 && !f.moving && same(f), `${g}: one finger moves it the same way`);
    ok(!errs.length, `${g}: no errors ${errs.slice(0, 2)}`); await c.close(); } }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
