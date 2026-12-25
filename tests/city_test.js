// Facts of a town in the bubble: on the map, at a dot, in the close-up, in a text, never in a quiz. node city_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], z = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const page = async (f, lang) => {
    const p = await (await br.createBrowserContext()).newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); await p.evaluateOnNewDocument(l => Object.defineProperty(navigator, "languages", {get:() => [l]}), lang);
    await p.setViewport({width:1200, height:760}); await p.goto(base + (lang === "de" ? "de/" : "") + "learnable-" + f + ".html"); await z(500); return p;
  };
  const said = p => p.evaluate(() => { const e = document.querySelector("#bubble.city"); return e?.matches(":popover-open") && !e.style.visibility ? e.innerText.replace(/\n/g, " / ") : ""; });
  const on = async (p, name, what = "text.town,text.b-city") => { // rest on a name (or on the dot of it) and read the bubble
    const find = () => p.evaluate((n, q) => { const e = [...document.querySelectorAll(q)].find(e => (!n || e.textContent === n) && e.checkVisibility() && (r => r.width && r.left > 0 && r.top > 60)(e.getBoundingClientRect())); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, name, what);
    let at = await find(); if (!at) return "not on the map: " + name; await p.mouse.move(at[0] + 90, at[1] + 70); await z(80); await p.mouse.move(at[0], at[1]); await z(150); // the names can move when the area lights up
    at = await find(); if (!at) return "not on the map: " + name; await p.mouse.move(at[0], at[1]); await z(800); return said(p);
  };
  const run = async (f, lang, road, wants) => {
    const p = await page(f, lang), n = `${f} ${lang}`; if (road) { await p.evaluate(() => setRoad(true)); await z(500); }
    for (const [t, rx] of wants) { const s = await on(p, t); ok(rx.test(s), `${n}: ${t}: ${s}`); }
    const d = await on(p, "", "circle.dot,circle.b-dot"); ok(/ \/ /.test(d), `${n}: a dot: ${d}`);
    await p.mouse.move(8, 400); await z(120); ok(!await said(p), n + ": gone when the mouse leaves"); ok(!p.er.length, `${n}: no errors ${p.er.slice(0, 2)}`); return p;
  };
  await Promise.all([
    (async () => { const p = await run("phone-codes-argentina", "en", false, [["Mendoza", /Mendoza \/ [\d,.]+ (million )?people \/ Phone code 261 \/ Capital of Mendoza \/ Known for: /], ["Rosario", /1\.\d million people \/ Phone code 341 \/ Known for/]]);
      await p.evaluate(() => { document.querySelector("#learn").click(); document.querySelectorAll("#teach [data-go]")[C.lesson.findIndex(s => s.zones)].click(); }); await z(600); const r = await p.$("#teach .ref-c"), t = await r.evaluate(e => { e.scrollIntoView({block:"center"}); return e.textContent; }); await z(200); await r.hover(); await z(1000); const s = await said(p); ok(s.startsWith(t + " / "), `a town in a text: ${s}`); await p.screenshot({path:out + "/city_text.png"}); await p.close(); })(),
    (async () => { const p = await run("phone-codes-south-africa", "de", true, [["Kapstadt", /Kapstadt \/ .+ Millionen Einwohner \/ Vorwahl 021 \/ Hauptstadt: Westkap/]]); await p.evaluate(() => begin()); await z(700); const s = await on(p, "", "text.town,text.b-city,circle.dot"); ok(!s || s.startsWith("not"), "nothing in a quiz: " + s); await p.close(); })(),
    (async () => { const p = await run("states-usa", "en", true, [["Chicago", /Phone code 312, 773/]]); await p.close(); })(),
    (async () => { const p = await run("phone-codes-vietnam", "de", false, [["Hải Phòng", /Einwohner \/ Vorwahl 225/]]); await p.close(); })(),
  ]);
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
