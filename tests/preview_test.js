// Shared links: the small pages in go/ lead to their view and keep everything behind ? and #, the headline names the view and nothing moves when it changes. node preview_test.js <puppeteer> <base url> <outdir>
// Pictures and tags are checked without a browser: node geoguessr/learn/tools/previews.js check
const fs = require("fs"), path = require("path"), pp = require(process.argv[2]), base = process.argv[3], G = path.join(__dirname, "..", "geoguessr"), ls = d => fs.readdirSync(path.join(G, d)).filter(f => f.endsWith(".html")).map(f => d + f), SITE = "https://dernamenlosedaniel.github.io/random/geoguessr/";
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; }, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js")), open = async (f, lang, w = 1366) => {
    const x = await br.createBrowserContext(), p = await x.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_|Failed to load/.test(m.text())) p.errs.push(m.text()); });
    await p.setViewport({width:w, height:844}); await p.evaluateOnNewDocument(l => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage["learn.lang"] = l; } }, lang); await p.goto(base + f); p.end = () => x.close(); return p;
  };
  const jobs = [...ls("go/"), ...ls("go/de/")].map(f => async () => { // every small page
    const lang = f.startsWith("go/de/") ? "de" : "en", t = fs.readFileSync(path.join(G, f), "utf8"), title = /<title>(.*?)<\/title>/.exec(t)[1].replace(/&amp;/g, "&"), [, page, id] = /<a href="[./de]*(learnable-[^?]+)\?mode=(\w+)"/.exec(t), to = base + (lang === "de" ? "de/" : "") + page;
    const p = await open(f + "?view=code&x=1#y=2", lang); await p.waitForFunction(() => typeof mode !== "undefined" && document.querySelector("h1")?.innerText, {timeout:15000}).catch(() => {}); await sleep(150);
    const s = await p.evaluate(() => ({mode:String(mode), title:document.title, h1:document.querySelector("h1").innerText, seen:performance.getEntriesByType("navigation")[0].name, at:HIST.address(document.documentElement.lang === "de" ? "learnable-" + location.pathname.split("learnable-")[1] + "?mode=" + mode + "&quiz" : location.pathname.split("/").pop() + "?mode=" + mode + "&quiz")})).catch(e => ({error:e.message}));
    ok(s.mode === id && s.title === title && s.h1 === title && s.seen === `${to}?mode=${id}&view=code&x=1#y=2` && !p.errs.length, `${f}: opens "${title}", address kept ${s.mode === id && s.h1 === title ? "" : JSON.stringify(s)} ${s.seen === `${to}?mode=${id}&view=code&x=1#y=2` ? "" : s.seen} ${p.errs}`);
    ok(s.at === `${f}?mode=${id}&quiz`, `${f}: this is the link that is shared ${s.at}`); await p.end();
  });
  const many = ls("").filter(f => /learnable-/.test(f) && fs.existsSync(path.join(G, "go")) && ls("go/").some(g => g.startsWith("go/" + f.slice(10, -5) + "-") && fs.readFileSync(path.join(G, g), "utf8").includes(`"../${f}?`)));
  for (const f of many) for (const lang of ["en", "de"]) for (const w of [390, 1366]) jobs.push(async () => { // the headline changes, nothing else moves
    const p = await open((lang === "de" ? "de/" : "") + f, lang, w); await sleep(300); const r = await p.evaluate(async () => {
      const ids = Object.keys(LEARN.views), set = m => typeof setLayer === "function" ? setLayer(m) : setMode(+m), at = () => ["header", "h1", "#learn", "#go", "#lang", "#stage"].map(s => { /* the height of the map depends on the panel below it */ const e = document.querySelector(s), r = e?.getBoundingClientRect(); return r ? [r.x, r.y, r.width, s === "#stage" ? 0 : r.height].map(Math.round).join() : ""; }).join("|"), out = [];
      for (const m of ids) { set(m); await new Promise(r => setTimeout(r, 60)); out.push([m, at(), document.querySelector("h1").innerText === LEARN.views[m].title && document.title === LEARN.views[m].title]); } return {out, wide:document.documentElement.scrollWidth - innerWidth, first:HIST.address(LEARN && location.pathname.split("/").pop() + "?mode=" + ids[0])};
    });
    ok(r.out.length > 1 && r.out.every(o => o[2]) && new Set(r.out.map(o => o[1])).size === 1 && r.wide <= 0, `${lang} ${f} ${w}: ${r.out.length} views, headline follows, nothing moves ${new Set(r.out.map(o => o[1])).size === 1 ? "" : JSON.stringify(r.out)}`);
    ok(r.first === (lang === "de" ? "de/" : "") + f + "?mode=" + r.out[0][0], `${lang} ${f} ${w}: the first view is shared as the page itself ${r.first}`); ok(!p.errs.length, `${lang} ${f} ${w}: no errors ${p.errs}`); await p.end();
  });
  await Promise.all(Array.from({length:6}, async () => { while (jobs.length) await jobs.shift()().catch(e => ok(false, e.message)); }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
