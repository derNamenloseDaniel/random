// Lessons: what a slide explains is practised there. Parts (3x, 04x, 19 to 35, the Midwest) and numbers of roads are clicked and written, and slides that were only read before have an exercise. node parts_write_test.js <puppeteer> <base url> <outdir> <page,page,...>
// de/<page>: the German one, <page>@390: on a phone. On every slide: all clicked, then all written, with one unknown, one wrong and one "Show me"
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], want = process.argv[5].split(","), z = ms => new Promise(r => setTimeout(r, ms));
const ONLY = {"plates-usa":["Easy to mix up", "It depends on the year"], world:["Flags that look alike", "Easy to get wrong"], "provinces-indonesia":["Directions in the names"], "provinces-philippines":["Directions in the names"]}; // slides without parts that are written, or without any writing
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  async function page(arg) {
    const [name, w = 1366] = arg.split("@"), de = name.startsWith("de/"), short = name.replace("de/", ""), p = await (await br.createBrowserContext()).newPage(), er = []; p.on("pageerror", e => er.push(e.message)); await p.setViewport({width:+w, height:w < 821 ? 844 : 768, isMobile:w < 821, hasTouch:w < 821}); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]);
    await p.evaluateOnNewDocument(de => { try { localStorage.setItem("learn.tip", "1"); localStorage.setItem("learn.lang", de ? "de" : "en"); } catch {} }, de); await p.goto(`${base}${de ? "de/" : ""}learnable-${short}.html`); await p.waitForSelector("#learn"); await z(300);
    const slides = await p.evaluate(only => { document.querySelector("#learn").click(); return C.lesson.map((s, n) => { const l = C.layers.find(l => l.id === (s.layer || C.layers[0].id)) || {}; return {n, t:s.en || s.t || [].concat(s.g || "")[0], write:!!s.write, hit:!!s.parts && !!s.write || !!s.write && l.ask === "shield" || only.includes(s.en || s.t)}; }).filter(s => s.hit); }, ONLY[short] || []); ok(slides.length > 0, `${arg}: ${slides.length} slides`);
    const st = () => p.evaluate(() => { const t = lesson?.test; return t && {key:t.key, part:t.part?.n || "", right:t.right, write:t.write, reveal:t.reveal, done:t.done, n:t.n}; }), msg = () => p.$eval(".tmsg", e => e.innerText.replace(/\s+/g, " "));
    const text = () => p.evaluate(() => { const t = lesson.test, n = t.part?.n; return !n ? L.ask === "name" ? I[t.key].n : String(codeOf(t.key)) : /^R?\d/.test(n) ? n.match(/\d[\dx]*/)[0].replace(/x/g, "") : n.replace(/\s*\(.*\)/, ""); }), type = async s => { await p.keyboard.type(s); await p.keyboard.press("Enter"); await z(25); };
    const click = () => p.evaluate(() => { const k = lesson.test.right[0]; lesson.click(k, {detail:1, clientX:0, clientY:0, pointerType:"mouse", target:document.querySelector(`#view .r[data-k="${k}"]`)}); });
    for (const s of slides) {
      const say = (c, m) => ok(c, `${arg} slide ${s.n + 1}, ${s.t}: ${m}`); await p.evaluate(n => document.querySelector(`#teach [data-go="${n}"]`).click(), s.n); await z(120);
      const way = await p.evaluate(() => [...document.querySelectorAll("#teach .twice small")].length); say(!!await p.$("#ty") && way === (s.write ? 2 : 0), `it can be tried${s.write ? ", clicking and writing" : ""} ${way}`); if (!await p.$("#ty")) continue;
      for (const zone of await p.evaluate(() => [...document.querySelectorAll("#teach [data-zone]")].map(e => e.dataset.zone)).then(l => l.length ? l : [null])) {
        if (zone) { await p.evaluate(q => document.querySelector(`#teach [data-zone="${q}"]`).click(), zone); await z(60); }
        await p.evaluate(() => document.querySelector("#ty").click()); await z(40); let t, n = 0; while ((t = await st()) && n++ < 130) { await click(); await z(12); } say(n > 1 && !t, `${zone || ""} ${n} clicked`); if (!s.write) continue;
        await p.evaluate(() => document.querySelector("#tgo")?.click()); await z(80); t = await st(); if (!t?.write) { say(false, "then comes the writing"); break; }
        const first = await p.evaluate(() => ({on:new Set([...document.querySelectorAll("#view .asked")].map(e => e.dataset.k)).size || document.querySelectorAll("#map .asked").length, names:[...document.querySelectorAll("#map text")].filter(e => e.getClientRects().length && lesson.test.part && e.textContent === lesson.test.part.n).length})); say(first.on > 0 && !first.names, `${t.right.length} places are marked, not named ${JSON.stringify(first)}`);
        await type("8888888"); let u = await st(); say(u.key === t.key && !u.reveal && (await msg()).includes("8888888"), `unknown: ${await msg()}`);
        const mine = await text(), other = await p.evaluate(() => { const t = lesson.test; if (t.part) { const q = lesson.now.parts.find(q => q.id !== t.part.id).n; return /^R?\d/.test(q) ? q.match(/\d[\dx]*/)[0].replace(/x/g, "") : q.replace(/\s*\(.*\)/, ""); } const k = lesson.now.pool.find(k => !t.right.includes(k)); return !k ? null : L.ask === "name" ? I[k].n : String(codeOf(k)); });
        if (other) { await type(other); u = await st(); say(u.key === t.key && u.reveal && (await msg()).includes(other), `wrong: ${await msg()}`); const seen = await p.evaluate(() => [document.querySelectorAll("#map .target").length, document.querySelectorAll("#map .bad").length]); say(seen[0] && seen[1], `yellow and red ${seen}`); if (!zone || s.n < 4) await p.screenshot({path:`${out}/partwrite_${arg.replace(/\W/g, "_")}_${s.n}.png`}); await type(mine); u = await st(); say(u && !u.reveal, "goes on with the right one"); }
        await p.evaluate(() => document.querySelector("#tshow").click()); u = await st(); say(u.reveal, `show me: ${await msg()}`);
        for (n = 0; n < 200 && (t = await st()); n++) { const a = await text(); await type(a); const v = await st(); if (v && v.key === t.key && v.done === t.done && v.reveal === t.reveal) { say(false, `"${a}" is not taken for ${t.part || t.key}: ${await msg()}`); break; } } say(!await st(), "written to the end");
        for (let i = 0; i < 2 && !await p.evaluate(() => !!lesson.now && !!JSON.parse(localStorage.getItem(C.id + ".lesson")).did?.[lesson.now.id + "|w"]); i++) { await p.evaluate(() => document.querySelector("#tre").click()); await z(60); for (n = 0; n < 200 && await st(); n++) await type(await text()); }
        say(await p.evaluate(() => !!JSON.parse(localStorage.getItem(C.id + ".lesson")).did?.[lesson.now.id + "|w"]), "without a mistake it is done"); await p.keyboard.press("Escape"); await z(40); if (!await p.evaluate(() => !!lesson)) { await p.evaluate(n => { document.querySelector("#learn").click(); document.querySelector(`#teach [data-go="${n}"]`).click(); }, s.n); await z(80); }
      }
      say(/\bok\b/.test(await p.evaluate(n => document.querySelector(`#teach [data-go="${n}"]`).className, s.n)), "the slide is green");
    }
    ok(!er.length, `${arg}: no errors ${er.slice(0, 2)}`); await p.browserContext().close();
  }
  for (const a of want) try { await page(a); } catch (e) { ok(false, `${a}: stopped: ${e.message.slice(0, 200)}`); }
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
