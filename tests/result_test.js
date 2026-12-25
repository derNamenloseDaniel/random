// Side panel after a round: details of an item are always at the top and in view, the result comes back afterwards at the same place.
const flip = async (p, tap) => { await (tap || p.touch ? p.tap("#go") : p.click("#go")); if (await p.evaluate(() => picking())) await p.$eval("#pgo", e => e.click()); }; // starts the chosen quiz, or stops the one that runs
const fs = require("fs"), path = require("path"), pp = require(process.argv[2]), b = process.argv[3], out = process.argv[4], only = process.argv[5], z = ms => new Promise(r => setTimeout(r, ms));
const pages = only ? only.split(",") : fs.readdirSync(path.join(__dirname, "..", "geoguessr")).filter(f => /^learnable-(?!overview)/.test(f)).map(f => f.slice(10, -5));
(async () => {
  const br = await pp.launch(require("./browser.js")), jobs = pages.flatMap(g => [[1440, 900], [1100, 640]].map(s => [g, ...s])), res = []; let next = 0, fails = 0;
  await Promise.all([...Array(4)].map(async () => { while (next < jobs.length) {
    const [g, w, h] = jobs[next++], c = await br.createBrowserContext(), p = await c.newPage(), bad = [], ok = (v, t) => { if (!v) bad.push(t); }, pic = /signs-usa|argentina/.test(g);
    p.on("pageerror", e => bad.push(e.message)); await p.setViewport({width:w, height:h}); await p.goto(b + `learnable-${g}.html`); await z(250);
    try {
      await p.evaluate(() => { const m = document.querySelector("#mfil details"); if (m) m.open = true; begin(); let n = 0; while (live()) { if (n++ < 2) answer(null); answer(typeof L !== "undefined" && L?.clues ? Q.right[0] : Q.key); if (live() && Q.ok) { clearTimeout(wait); ask(); } } });
      const look = () => p.evaluate(() => { const at = s => { const e = document.querySelector(s); if (!e || !e.offsetHeight) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; return {hud:at("#hud"), code:at("#code"), find:at("#lookup"), filter:at("#mfil"), y:document.querySelector("#panel").scrollTop, H:innerHeight}; });
      const pts = await p.evaluate(() => { const r = map.getBoundingClientRect(), o = {}, sea = []; for (let x = r.left + 130; x < r.right - 20; x += 14) for (let y = r.top + 20; y < r.bottom - 120; y += 14) {
        const e = document.elementFromPoint(x, y); if (!e || !map.contains(e) || e.closest("button,a")) continue; const k = typeof under === "function" ? under({clientX:x, clientY:y, target:e, pointerType:"mouse"}) : e.dataset?.k; if (k) o[k] ||= [x, y]; else sea.push([x, y]); }
        const v = Object.values(o); return {on:[0, .3, .6, .9].map(q => v[Math.floor(q * v.length)]).filter(Boolean), sea:typeof under === "function" ? sea[0] : [300, 8]}; }); // Argentina and Vietnam keep the last area open until the mouse leaves the map
      const go = async q => { await p.mouse.move(q[0] + 1, q[1]); await p.mouse.move(...q); await z(90); }, shown = s => s.code && !s.hud && !s.filter && s.code[0] >= 0 && s.code[1] <= s.H && s.code[0] - s.find[1] < 60, J = JSON.stringify;
      ok(pts.on.length > 1 && pts.sea, "no places found"); const r0 = await look(); ok(r0.hud && r0.find[1] <= r0.hud[0] && r0.hud[0] - r0.find[1] < 30, "result below the search " + J(r0));
      await p.evaluate(() => keepResult(2500)); await go(pts.on[0]); let s = await look(); ok(s.hud && !s.code && s.hud.join() === r0.hud.join(), "a new result stays for a moment " + J(s)); await z(2600); s = await look(); ok(shown(s), "then the item is shown " + J(s));
      for (const q of pts.on) { await go(q); s = await look(); ok(shown(s) && s.find.join() === r0.find.join(), "pointed at " + J(s)); } if (pic) await p.screenshot({path:`${out}/result_${g}_${w}_item.png`});
      await go(pts.sea); s = await look(); ok(J([s.hud, s.filter, s.find]) === J([r0.hud, r0.filter, r0.find]) && !s.code, "result is back " + J(s)); if (pic) await p.screenshot({path:`${out}/result_${g}_${w}.png`});
      const y = await p.evaluate(() => { const e = document.querySelector("#panel"); e.scrollTop = 120; return e.scrollTop; }); await go(pts.on[1]); s = await look(); ok(shown(s), "in view from a scrolled panel " + J(s)); await go(pts.sea); s = await look(); ok(s.y === y, `scrolled back to ${y}: ${s.y}`); await p.evaluate(() => { document.querySelector("#panel").scrollTop = 0; });
      await p.click("#hud [data-m]"); await z(90); s = await look(); ok(shown(s), "a missed one " + J(s)); await p.keyboard.press("Escape"); await z(60); await go(pts.sea); s = await look(); ok(s.hud && !s.code, "Escape goes back to the result " + J(s));
      await p.click("#hud [data-m]"); await z(60); await p.click("#x"); await z(60); await go(pts.sea); s = await look(); ok(s.hud && !s.code, "x goes back to the result " + J(s)); await p.keyboard.press("Escape"); await z(60); s = await look(); ok(!s.hud && s.find, "Escape closes the result");
      await go(pts.on[0]); s = await look(); ok(shown(s), "without a result at once " + J(s)); await flip(p); await z(100); s = await look(); ok(s.hud && !s.code && s.y === 0, "next round starts at the top " + J(s));
    } catch (e) { bad.push(e.message); }
    fails += bad.length; res.push(`${bad.length ? "FAIL" : "ok  "} ${g} ${w}x${h}: ${bad.length ? bad.slice(0, 4).join("\n       ") : "details in view, result comes back"}`); await c.close(); } }));
  console.log(res.sort().join("\n")); await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
