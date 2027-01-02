// The button that starts a quiz (seatGo in learn/picker.js): large in the panel, in the header while a quiz runs, is chosen, or the panel shows something else. Nothing beside it moves. And the choice "Only in GeoGuessr" of the world maps
// At 320 px "Stop" may push the tabs: the page has moved on to the question by then
// node go_test.js <puppeteer> <base url> <outdir>
const [, , lib, from] = process.argv, pp = require(lib), z = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) bad++; };
(async () => {
  const base = await require("./serve.js")(from) /* over http: what is saved is there on the next page */, br = await pp.launch(require("./browser.js"));
  const open = async (f, w, h) => {
    const p = await (await br.createBrowserContext()).newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: w < 900 }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await p.evaluateOnNewDocument(() => { localStorage.setItem("learn.lang", "en"); localStorage.setItem("learn.tip", "1"); }); await p.goto(base + f); await z(500); return p;
  };
  const at = p => p.evaluate(() => {
    const r = s => { const e = [...document.querySelectorAll(s)].find(e => e.offsetWidth); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top + scrollY, q.width, q.height].map(Math.round); }, g = document.querySelector("#go");
    return {go:r("#go"), gg:r("#do .gg"), prog:r("#prog"), codes:r("#codes"), beside:[r("#learn"), r("header .seg"), r("#navb") || r("#gear") /* on a phone the settings take the place of the menu during a quiz */], in:g.closest("header") ? "header" : g.closest("#gobox") ? "panel" : "?", text:g.innerText.trim(), wide:document.documentElement.scrollWidth > innerWidth};
  });
  const PAGES = ["world-side.html", "learnable-phone-codes-argentina.html", "learnable-states-germany.html", "learnable-poles-world.html"], SIZES = [[1366, 768], [390, 844], [844, 390], [360, 740], [320, 568]];
  const one = async (f, w, h) => {
    const n = `${f} ${w}`, p = await open(f, w, h), side = w > 820 || h < 500, a = await at(p), still = b => a.beside.every((r, i) => { const s = b.beside[i]; return !r === !s && (!r || r.every((v, k) => Math.abs(v - s[k]) <= 2)); });
    ok(a.in === "panel" && a.text === "Play a quiz" && !a.wide, `${n}: large in the panel ${JSON.stringify([a.in, a.text])}`); ok(a.go[3] >= (w < 900 ? 1.15 : 1.5) * a.gg[3] /* with a finger both need 44 px */ && a.go[1] < a.gg[1], `${n}: above GeoGuessr and larger ${a.go} | ${a.gg}`); ok(!a.codes || a.codes[1] > a.gg[1], n + ": what opens comes last");
    ok(a.go[1] > a.prog[1], n + ": below the progress"); if (h > 600) ok(a.go[1] + a.go[3] <= h, n + ": seen without scrolling");
    await p.$eval("#go", e => { e.focus(); e.click(); }); await z(250); let b = await at(p); ok(!b.go && still(b) && !b.wide, `${n}: away while choosing, nothing beside it moves ${still(b) ? "" : JSON.stringify([a.beside, b.beside])}`);
    await p.keyboard.press("Escape"); await z(250); b = await at(p); ok(b.in === "panel" && await p.evaluate(() => document.activeElement.id === "go"), n + ": back in the panel, still with the focus");
    await p.evaluate(() => { document.querySelector("#go").click(); document.querySelector("#pgo").click(); }); await z(500); b = await at(p); ok(b.in === "header" && b.text === "Stop" && (still(b) || w < 345), `${n}: "Stop" in the header ${still(b) ? b.text : JSON.stringify([a.beside, b.beside])}`);
    await p.$eval("#go", e => e.click()); await z(300); b = await at(p); ok(b.in === "panel" && b.text === "Play a quiz", n + ": and back after the quiz"); ok(!p.er.length, `${n}: no errors ${p.er}`); await p.browserContext().close();
  };
  const fold = async () => {
    const p = await open("learnable-states-germany.html", 1366, 768); await p.evaluate(() => setBare(true)); await z(300); let a = await at(p); ok(a.in === "header" && a.text === "Quiz" && !!a.go, "closed panel: in the header");
    await p.evaluate(() => document.querySelector("#unfold").click()); await z(200); a = await at(p); ok(a.in === "panel", "open again: in the panel"); await p.browserContext().close();
  };
  const maps = async (f, w) => { // the switch on the map and the choice in the picker are one, a quiz stays on its map
    const n = `${f} ${w}`, p = await open(f, w, 844), now = () => p.evaluate(() => [document.body.classList.contains("road"), document.querySelector("#pick input[name=map]:checked")?.value, getComputedStyle(document.querySelector("#vMap")).visibility].join());
    const at = () => p.evaluate(() => JSON.stringify([...document.querySelectorAll("#zoom button")].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect()).map(r => [r.left, innerWidth < 900 ? 0 : r.bottom].map(Math.round)))), a = await at();
    await p.$eval("#go", e => e.click()); await z(250); ok(await now() === "false,,visible", n + ": code map in both"); await p.$eval("#vMap", e => e.click()); await z(200); ok(await now() === "true,1,visible", n + ": switched on the map, the picker follows"); await p.$eval("#pick input[name=map][value='']", e => e.click()); await z(200); ok(await now() === "false,,visible", n + ": switched in the picker, the map follows");
    await p.click("#pgo"); await z(400); await p.$eval("#vMap", e => e.click()); await p.keyboard.press("r"); await z(200); const q = await p.evaluate(() => [live(), document.body.classList.contains("road"), getComputedStyle(document.querySelector("#vMap")).visibility].join()); ok(q === "true,false,hidden", `${n}: a quiz stays on its map ${q}`); ok(a === await at(), n + ": the buttons of the map stay where they are");
    await p.$eval("#go", e => e.click()); await z(300); await p.$eval("#vMap", e => e.click()); await z(200); ok(await p.evaluate(() => document.body.classList.contains("road")), n + ": after it the switch works again"); ok(!p.er.length, `${n}: no errors ${p.er}`); await p.browserContext().close();
  };
  const which = async w => {
    const p = await open("learnable-world.html?mode=view", w, 844), n = "In GeoGuessr? " + w, a = await p.evaluate(() => [document.querySelector("[data-layer=view]").innerText.trim(), document.querySelector("#say").innerText, document.documentElement.scrollWidth <= innerWidth]); ok(a[0] === "In GeoGuessr?" && / Answer yes or no\.$/.test(a[1]) && a[2], `${n}: a question, and what is asked ${a[0]}`);
    await p.$eval("#go", e => e.click()); await z(250); ok(/Answer yes or no\./.test(await p.$eval("#pick .psay", e => e.innerText)), n + ": the picker says it, too"); await p.browserContext().close();
  };
  const say = async (f, w, h) => { // one sentence above the button, another view has another one, and nothing moves
    const n = `${f} ${w}: the sentence`, p = await open(f, w, h), look = () => p.evaluate(() => { const s = document.querySelector("#say"), g = document.querySelector("#go"), r = document.createRange(); r.selectNodeContents(s); return [s.innerText, Math.round(s.getBoundingClientRect().height), Math.round(g.getBoundingClientRect().top - r.getBoundingClientRect().bottom), s.scrollWidth <= s.clientWidth + 1]; });
    const seen = new Set(), tops = new Set(), l = await p.$$eval("header .seg button", l => l.length); for (let i = 0; i < Math.max(1, l); i++) { if (l) await p.evaluate(i => document.querySelectorAll("header .seg button")[i].click(), i); await z(200); const a = await look(); seen.add(a[0]); tops.add(a[1]); ok(a[0].length > 20 && a[2] >= 4 && a[2] <= 20 && a[3], `${n} is right above the button ${JSON.stringify(a)}`); }
    ok(seen.size === Math.max(1, l), n + " differs in every view"); ok(w < 345 || tops.size === 1, `${n}: always the same height ${[...tops]}`);
    await p.$eval("#go", e => e.click()); await z(250); ok(seen.has(await p.$eval("#pick .psay", e => e.innerText)), n + " is in the picker"); await p.evaluate(() => document.querySelector("#pgo").click()); await z(400); ok(await p.evaluate(() => !document.querySelector("#say").offsetWidth), n + " is away during a quiz"); ok(!p.er.length, `${n}: no errors ${p.er}`); await p.browserContext().close();
  };
  const closed = async () => { const p = await open("learnable-phone-codes-argentina.html", 390, 844); await p.evaluate(() => setBare(true)); await z(400); const a = await at(p); ok(a.in === "header" && !!a.go && await p.evaluate(() => !document.querySelector("aside").offsetWidth), "closed panel, phone codes: in the header"); await p.browserContext().close(); };
  const lesson = async () => { const p = await open("learnable-states-germany.html", 1366, 768); await p.click("#learn"); await z(700); const a = await at(p); ok(a.in === "header" && !!a.go, "in a lesson: in the header"); await p.browserContext().close(); };
  const scope = async w => {
    const n = "In GeoGuessr " + w, p = await open("world-side.html", w, 844), look = () => p.evaluate(() => ({on:[...document.querySelectorAll("#svsw button")].map(b => b.getAttribute("aria-pressed")).join(), key:document.querySelector("#info").innerText.match(/\d+/g).map(Number), text:document.querySelector("#ptext").textContent, cn:E.CN.getAttribute("class"), de:E.DE.getAttribute("class"), h:document.querySelector("#prog").getBoundingClientRect().top + scrollY}));
    const a = await look(); await p.click('#svsw [data-sv="1"]'); await z(200); const b = await look(); ok(a.on === "true,false" && b.on === "false,true", n + ": the switch"); ok(a.key[0] + a.key[1] === 197 && b.key[0] + b.key[1] === 102 && / 102 /.test(b.text), `${n}: the legend counts ${b.key}`);
    ok(!/ off/.test(a.cn) && / off/.test(b.cn) && !/ off/.test(b.de), n + ": China steps back, Germany stays"); ok(a.h === b.h, n + ": nothing moves");
    await p.$eval("#go", e => e.click()); await z(200); ok(await p.$eval("#pick input[name=scope][value='1']", e => e.checked), n + ": the same choice among the quizzes"); await p.keyboard.press("Escape"); await p.goto(base + "learnable-world.html"); await z(500); await p.click("[data-layer=side]"); await z(200); const c = await look(); ok(c.on === "false,true" && / off/.test(c.cn), n + ": kept after loading again");
    await p.click("[data-layer=view]"); await z(200); ok(await p.evaluate(() => [...document.querySelectorAll("#svsw button")].every(b => b.disabled) && !/ off/.test(E.CN.getAttribute("class"))), n + ": not where the question is which ones"); ok(!p.er.length, `${n}: no errors ${p.er}`); await p.browserContext().close();
  };
  const jobs = [...PAGES.flatMap(f => SIZES.map(([w, h]) => () => one(f, w, h))), fold, lesson, closed, ...["learnable-road-letters-spain.html", "learnable-phone-codes-usa.html", "learnable-phone-codes-argentina.html", "learnable-highways-usa.html"].flatMap(f => [[1366, 768], [390, 844], [320, 568]].map(([w, h]) => () => say(f, w, h))), () => which(1366), () => which(360), ...["learnable-states-germany.html", "learnable-phone-codes-argentina.html"].flatMap(f => [1366, 390].map(w => () => maps(f, w))), () => scope(1366), () => scope(390)];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await j(); } catch (e) { ok(false, String(e.message).slice(0, 300)); } } })); await br.close(); console.log(bad ? bad + " FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
})();
