// A phone or road number is never wider than its box: every format of every page, in the quiz and in "Teach me". node fit_test.js <puppeteer> <base url> <outdir> [part of the page name]
const pp = require(process.argv[2]), base = process.argv[3], only = process.argv[5], fs = require("fs"), path = require("path"); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const PAGES = fs.readdirSync(path.join(__dirname, "../geoguessr")).filter(f => /^learnable-(phone-codes|road-numbers|road-letters)/.test(f) && (!only || RegExp(only).test(f)));
(async () => {
  const br = await pp.launch(require("./browser.js")), jobs = PAGES.flatMap(f => ["", "de/"].map(l => l + f)), run = async f => {
    const p = await (await br.createBrowserContext()).newPage(), er = []; p.on("pageerror", e => er.push(e.message)); await p.evaluateOnNewDocument(() => { try { localStorage.setItem("lang", "x"); } catch {} });
    for (const [w, h] of [[1713, 880], [1366, 768], [900, 700], [390, 844], [320, 640]]) {
      await p.setViewport({width:w, height:h}); await p.goto(base + f); await new Promise(r => setTimeout(r, 250));
      const r = await p.evaluate(() => {
        const keys = [...document.querySelectorAll("[data-layer],[data-mode]")].map(b => b.dataset.layer || b.dataset.mode), bad = new Set(); let n = 0;
        const F = typeof C !== "undefined" && C.formats || window.LEARN?.formats; if (!F) return {n:-1, bad:[]};
        const measure = (box, k, code, where) => { const top = (a, b) => b, low = (a, b) => a; for (const rnd of [low, top, (a, b) => a + Math.random() * (b - a + 1) | 0]) for (const s of F(k, rnd)) { const t = code && code !== k && code.endsWith(k) && s.includes(code.slice(0, -k.length) + "{}") ? s.replace(code.slice(0, -k.length) + "{}", "<mark>" + code + "</mark>") : s.replace("{}", "<mark>" + k + "</mark>"); box.innerHTML = "<span>" + t + "</span>"; window.fitNumber?.(box); n++; const a = box.getBoundingClientRect(), b = box.firstElementChild.getBoundingClientRect(); if (b.left < a.left - .5 || b.right > a.right + .5 || box.scrollWidth > box.clientWidth + 1) bad.add(where + ": " + s + " " + Math.round(b.width) + ">" + Math.round(a.width)); } };
        if (typeof setLayer === "function" && L.ask !== "number") { const l = C.layers.find(l => l.ask === "number"); if (l) setLayer(l.id); } begin(); const q = document.querySelector("#num"); if (q && !q.hidden) for (const k of (typeof KS !== "undefined" ? KS : Object.keys(D.r2)).slice(0, 60)) measure(q, k, typeof codeOf === "function" && typeof KS !== "undefined" ? codeOf(k) : k, "quiz");
        stop(); document.querySelector("#learn").click(); const box = document.querySelector("#teach .tbody"), T = box && Object.assign(document.createElement("div"), {className:"tnum"}); if (T && typeof codeOf !== "function") { box.append(T); for (const k of Object.keys(D.r3)) measure(T, k, k, "lesson"); T.remove(); }
        return {n, bad:[...bad], wide:document.documentElement.scrollWidth > innerWidth}; });
      ok(!r.bad.length && !r.wide && !er.length, `${f.replace("learnable-", "").replace(".html", "")} ${w}: ${r.n} numbers fit ${r.bad.slice(0, 3)} ${er.slice(0, 1)}`);
    } await p.close(); };
  await Promise.all([1, 2, 3].map(async () => { for (let j; j = jobs.shift();) await run(j).catch(e => ok(false, j + " stopped: " + e.message.slice(0, 200))); })); await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
