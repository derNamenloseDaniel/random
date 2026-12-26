// Vietnam: provinces since 2025 and before, each with its own quiz, lesson and road map. node old_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  await Promise.all([1440, 390].map(async w => {
    const touch = w < 800, p = await (await br.createBrowserContext()).newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.setViewport({width:w, height:900, hasTouch:touch, isMobile:touch}); await p.goto(base + "learnable-provinces-vietnam.html?view=code"); await sleep(300);
    const press = async s => { touch ? await p.tap(s) : await p.click(s); await sleep(300); };
    let a = await p.evaluate(() => [mode, all().length, [...document.querySelectorAll("[data-layer]")].map(b => b.textContent).join()]); ok(a.join("|") === "province|34|Since 2025,Before 2025", `${w}: starts with today's ${a}`);
    await press('[data-layer="old"]'); a = await p.evaluate(() => [mode, all().length, KS.length, view.querySelectorAll(".r").length]); ok(a.join() === "old,63,63,63", `${w}: ${a}, every old one is asked`);
    if (!touch) { const n = await p.evaluate(() => [...main.gL.querySelectorAll("text")].filter(e => e.getClientRects().length).length); ok(n > 35, `${w}: ${n} names on the whole map`); }
    a = await p.evaluate(() => Object.keys(OLD).map(k => { const n = nowIn(k) || (OLD[k].n === "Thừa Thiên Huế" ? "Huế" : OLD[k].n), v = Object.values(D.layers.province.items).find(v => v.n === n), [x, y] = OLD[k].l[0]; if (!v) return OLD[k].n; const e = document.createElementNS("http://www.w3.org/2000/svg", "path"); e.setAttribute("d", v.d); view.append(e); const r = e.isPointInFill(new DOMPoint(x, y)); e.remove(); return r ? 0 : OLD[k].n; }).filter(Boolean)); ok(!a.length, `${w}: every old province lies in the one it is said to be in now ${a}`);
    ok(await p.evaluate(() => Object.keys(OLD).filter(k => WAS[k].endsWith("Unchanged.")).sort().join() === C.lesson.find(s => s.ch === "old").keys.slice().sort().join()), w + ": the unchanged ones of the lesson are right");
    // the lesson: every old group has all its names on the map
    const lost = await p.evaluate(async () => { document.querySelector("#learn").click(); const o = []; for (const [i, s] of C.lesson.entries()) if (s.layer === "old" && s.g) { document.querySelectorAll("#teach [data-go]")[i].click(); await new Promise(r => setTimeout(r, 450)); const t = [...main.gL.querySelectorAll("text")].filter(e => e.getClientRects().length).map(e => e.textContent).join(" "); for (const v of Object.values(OLD)) if (v.g === s.g && !v.n.split(" ").every(x => t.includes(x))) o.push(v.n); } return o; });
    ok(!lost.length, `${w}: every name of a group is on its map ${lost}`); await p.screenshot({path:`${out}/old_lesson_${w}.png`}); await p.keyboard.press("Escape"); await sleep(250); ok(await p.evaluate(() => !lesson && mode === "old"), w + ": the lesson comes back to the same set");
    // road map: the quiz shows no name that it asks for
    await press("#vMap"); ok(await p.evaluate(() => onRoad() && document.querySelector("#vMap span").textContent === "Province map" && document.querySelector("#blindrow span").textContent === "Show old provinces"), w + ": road map"); await p.evaluate(() => begin()); await sleep(300);
    a = await p.evaluate(() => { const T = [...main.gT.querySelectorAll("text"), ...main.gL.querySelectorAll("text")].filter(e => e.getClientRects().length).map(e => e.textContent); return [T.filter(t => Object.values(OLD).some(v => v.n === t)), T.length]; }); ok(!a[0].length && a[1] > (w < 500 ? 3 : 5), `${w}: ${a[1]} other names in the road quiz, none is an answer ${a[0]}`); await p.screenshot({path:`${out}/old_road_${w}.png`});
    await p.evaluate(() => { while (live()) answer(Q.key); }); await sleep(200); ok(await p.evaluate(() => Object.keys(RIGHT["mixed.road"]).filter(k => k.startsWith("old/")).length === 63 && !Object.keys(RIGHT["mixed.road"]).some(k => k.startsWith("province/"))), w + ": its own score"); ok(!errs.length, `${w}: no errors ${errs}`);
  }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL run", e.message); process.exit(1); });
