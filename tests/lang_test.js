// The pages in other languages: nothing English is left, every place is still found in the texts, and the flag switches between them.
// node lang_test.js <puppeteer> <base url> <outdir> <flag | parts of page names,... >
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], fs = require("fs"), path = require("path"), want = (process.argv[5] || "flag").split(","), sleep = ms => new Promise(r => setTimeout(r, ms)), shots = !!process.env.SHOTS;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const PAGES = fs.readdirSync(path.join(__dirname, "../geoguessr")).filter(f => /^learnable-/.test(f)).map(f => f.slice(10, -5));
/* words that no German text has, except in names and in what is quoted */
const ENGLISH = /\b(the|of|and|with|this|that|these|click|which|from|your|you|is|are|to|for|not|than|has|have|look|its|all|area|areas|digits?|codes?|north|south|east|map|maps|quiz me|show|right|town|towns|city|cities|learned|today|yesterday|tomorrow|days?|round|missed|next|back|part|parts|states?|province|provinces|country|countries|roads?|signs?|poles?|capital|flags?|islands)\b/i;
const NAMES = /(New York City|Mountain Province|Jammu and Kashmir|Newfoundland and Labrador|Daman and Diu|Andaman and Nicobar|State of Mexico|Port of Spain|Northwest Territories|City of [A-Z]\w+|Ho Chi Minh City|Hồ Chí Minh City|MINH CITY|[A-Z]\w+ City|Prince Edward Island|Rhode Island|Cape Town|East London|Free State|(North|South|East|West|Northern|Southern|Eastern|Western)( Central)?( |-)[A-Z]\p{L}+|North West|[A-Z]\p{L}+ (North|South|East|West|Island|Islands|Road|River)\b|(FARM|RANCH) ROAD|Rio Grande|New \p{L}+|Google Maps|GeoGuessr|Street View|OpenStreetMap( contributors)?|Natural Earth|Plonk It|Municipal Demarcation Board|Province of \w+|Garden Route|Wild Coast|Farm to Market|Ranch to Market|Union Jack|Fort Kent|West Fargo|Public domain|Off-center|Country Road|Interstate \d+|Boojum|Robert Sobukwe|KuGompo City|State Route|Hudson Bay|Schottische? Island|Terre Haute|West Virginia|State[- ]Highway|State College|(Keystone|Beehive) State|Old Man of the Mountain|Keystone State|State Route|Bengal|The Oaks|Province de|State of(?= México|$)|^ ?City, Buffalo|Round Rock)/gu;
const left = t => t.replace(NAMES, " ").replace(/"[^"]*"|„[^“]*“|\([^)]*\)/g, " ").split("\n").map(s => s.trim()).filter(s => ENGLISH.test(s) && !/^(CC|©|IS$|TO(,|$)|OF$|HAS$|Andere Kennzeichen|Foto: |MINH CITY)|nach Karten suchen: |South und US 71|Zwei Straßen: .*Kanada durch Albany|Master List|City, Buffalo|^answer|^State of$|^City$|Isle of Man/.test(s));

(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await pp.launch(require("./browser.js"));
  async function open(url, w = 1440, h = 900, store) {
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(), touch = w < 821; p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => m.type() === "error" && p.errs.push(m.text())); p.on("requestfailed", r => /ERR_ABORTED/.test(r.failure()?.errorText) || p.errs.push("failed " + r.url()));
    await p.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    if (url.startsWith("de/")) store = { "learn.lang": "de", ...store }; // else it would open in the language of the browser
    if (store) await p.evaluateOnNewDocument(s => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; for (const k in s) localStorage.setItem(k, s[k]); }, store); await p.goto(base + url); await sleep(300); p.end = () => ctx.close(); return p;
  }

  if (want.includes("flag")) for (const [f, q] of [["learnable-overview.html", ""], ["learnable-states-usa.html", "?mode=state&view=road"], ["learnable-phone-codes-argentina.html", "?mode=3"]]) for (const w of [1440, 390]) {
    const p = await open(f + q, w, w < 821 ? 844 : 900, { "learn.lang": "", "usstates.levels": '{"state/TX":3}' }), n = `${f} ${w}`, tap = s => w < 821 ? p.tap(s) : p.click(s), at = () => p.evaluate(() => [...document.querySelectorAll("#go,#map,#q,main,header")].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join("|"));
    const a = await at(); ok(await p.evaluate(() => { const r = document.querySelector("#lang").getBoundingClientRect(), hits = [...document.querySelectorAll("header a, header button:not(#lang), header h1, header input")].filter(e => { const q = e.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top && e.offsetParent; }); return r.width >= 40 && r.height >= 36 && r.right <= innerWidth && r.top >= 0 && document.documentElement.scrollWidth <= innerWidth && !hits.filter(e => e.tagName !== "H1" || (() => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right > r.left; })()).length; }), n + ": the flag is in view and covers nothing");
    await tap("#lang"); await sleep(80); const b = await p.evaluate(() => { const b = document.querySelector("#lang").getBoundingClientRect(), l = document.querySelector("#langs").getBoundingClientRect(); return { rows: [...document.querySelectorAll("#langs a")].map(a => a.innerText.trim()), svg: document.querySelectorAll("#langs svg").length, joined: Math.abs(b.right - l.right) < 2 && l.top <= b.bottom && l.top > b.top, inside: l.left >= 0 && l.right <= innerWidth && l.bottom <= innerHeight, at: [b.right - l.right, l.top - b.bottom].map(Math.round), free: document.elementFromPoint(l.left + 30, l.top + 30)?.closest("#langs") !== null }; });
    if (shots) await p.screenshot({ path: `${out}/lang_${f.slice(10, -5)}_${w}.png` });
    ok(b.rows.join() === "English,Deutsch" && b.svg === 2 && b.joined && b.inside && b.free && a === await at(), `${n}: a click opens the list at the flag, nothing moves ${JSON.stringify(b)}`);
    if (w > 820) { await p.keyboard.press("Escape"); ok(await p.evaluate(() => document.querySelector("#langs").hidden), n + ": Escape closes it"); await p.click("#lang"); }
    await Promise.all([p.waitForNavigation(), tap("#langs a[data-lang=de]")]); await sleep(300);
    ok(p.url() === base + "de/" + f + q && await p.evaluate(() => document.documentElement.lang === "de" && (localStorage["usstates.levels"] || "").includes("TX")), `${n}: a click on the German flag leads to the same page ${p.url().slice(-60)}`); if (shots) await p.screenshot({ path: `${out}/lang_${f.slice(10, -5)}_${w}_de.png` });
    if (f.includes("usa")) ok(await p.evaluate(() => mode === "state" && street), n + ": with the same map");
    await p.goto(base + f + q); await sleep(500); ok(p.url() === base + "de/" + f + q, n + ": the choice is remembered on English addresses");
    await tap("#lang"); await sleep(80); await Promise.all([p.waitForNavigation(), tap("#langs a[data-lang=en]")]); await sleep(300); ok(p.url() === base + f + q && await p.evaluate(() => document.documentElement.lang === "en" && localStorage["learn.lang"] === "en"), n + ": and back to English");
    ok(!p.errs.length, n + ": no errors " + p.errs.join("; ").slice(0, 200)); await p.end();
  }

  for (const f of PAGES.filter(f => want.some(w => w && f.includes(w)))) {
    const p = await open(`de/learnable-${f}.html`), url = `learnable-${f}.html`, found = new Map(), take = async where => { for (const s of left(await p.evaluate(() => { const vis = document.body.innerText, attr = [...document.querySelectorAll("[title],[aria-label],[placeholder],[alt]")].filter(e => !e.closest("#langs")).flatMap(e => ["title", "aria-label", "placeholder", "alt"].map(a => e.getAttribute(a)).filter(Boolean)); return vis + "\n" + attr.join("\n"); }))) if (!found.has(s)) found.set(s, where); };
    const quizjs = await p.evaluate(() => typeof L !== "undefined" && typeof KS !== "undefined"); await take("page"); if (shots) await p.screenshot({ path: `${out}/de_${f}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll("header .btn,header .seg button,header .seg a,#learn")].some(e => e.scrollWidth > e.clientWidth + 1)), f + ": the header fits");
    await p.evaluate(() => { for (const d of document.querySelectorAll("details:not([name])")) d.open = true; }); await take("page, sections open");
    for (const i of [...Array(await p.evaluate(() => document.querySelectorAll("details[name]").length)).keys()]) { await p.evaluate(i => { const d = document.querySelectorAll("details[name]")[i]; if (d) d.open = true; }, i); await take("section " + i); }
    if (quizjs) { // the side panel of every item, hints, all kinds of questions
      for (const l of await p.evaluate(() => C.layers.map(l => l.id))) {
        await p.evaluate(l => setLayer(l), l); const t = await p.evaluate(() => { const o = []; for (const k of Object.keys(I)) { show(k); o.push(document.querySelector("#info").innerText); } show(null); return o.join("\n"); }); for (const s of left(t)) if (!found.has(s)) found.set(s, "panel " + l);
      }
    }
    await p.click("#go").catch(() => {}); await sleep(120); await take("choose a quiz"); if (shots) await p.screenshot({ path: `${out}/de_${f}_pick.png` });
    if (await p.$("#pgo")) { await p.click("#pgo"); await sleep(150); await take("question"); await p.evaluate(() => { try { hint(); } catch {} }); await take("hint"); await p.evaluate(() => { try { answer(null); } catch {} }); await sleep(80); await take("answer"); if (shots) await p.screenshot({ path: `${out}/de_${f}_quiz.png` }); }
    await p.goto(base + "de/" + url); await sleep(250);
    if (await p.$("#learn")) {
      await p.click("#learn"); await sleep(150); const n = await p.evaluate(() => C.lesson.length); for (let i = 0; i < n; i++) { await take("lesson " + (i + 1)); if (i < n - 1) { await p.evaluate(() => (document.querySelector("#tn") || document.querySelector("#tnext"))?.click()); await sleep(60); } }
    }
    ok(!found.size, `${f}: all German${[...found].slice(0, 40).map(([s, w]) => `\n       ${w}: ${s.slice(0, 160)}`).join("")}`); ok(!p.errs.length, `${f}: no errors ${[...new Set(p.errs)].join("; ").slice(0, 300)}`);
    /* the texts of both pages in the same order: as many places marked in each */
    if (f !== "overview") {
      const marks = async q => { await q.evaluate(() => { try { document.querySelector(".tx,#tx")?.click(); } catch {} }); return q.evaluate(() => { const o = [], t = (s, w) => { if (typeof s === "string" && s) o.push([s, ((refs.text && typeof L !== "undefined" && typeof KS !== "undefined" ? refs.link(s.includes("<") ? s : esc(s), w) : refs.link(s)).match(/data-ref=/g) || []).length]); };
        for (const l of C.layers || []) { for (const g of Object.values(l.groups)) { t(g.k, l.id + "/"); for (const q of g.ways || []) t(q[1], l.id + "/"); } for (const k in l.hints || {}) t(l.hints[k], l.id + "/" + k); for (const k in D.layers[l.id].items) t(D.layers[l.id].items[k].hint, l.id + "/" + k); }
        for (const g of Object.values(C.families || {})) for (const q of g.ways || []) t(q[1]); for (const k in C.hints || {}) t(C.hints[k]); for (const k in C.borders || {}) t(C.borders[k]); for (const s of C.lesson || []) { const w = (s.layer || C.layers?.[0].id) + "/"; t(s.html, w); for (const k in s.rows || {}) t(s.rows[k], w); for (const k in s.about || {}) t(s.about[k], w); } t(C.intro, "/"); return o; }); };
      await p.goto(base + "de/" + url); await sleep(200); const e = await open(url), A = await marks(e), B = await marks(p), less = A.map((a, i) => [a, B[i]]).filter(([a, b]) => !b || b[1] < a[1]); await e.end();
      ok(A.length === B.length && !less.length, `${f}: every place is found in ${A.length} German texts${less.slice(0, 25).map(([a, b]) => `\n       ${a[1]} > ${b?.[1]}: ${a[0].slice(0, 90)} | ${b?.[0].slice(0, 110)}`).join("")}${less.length > 25 ? `\n       and ${less.length - 25} more` : ""}`);
    }
    await p.end();
  }
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exitCode = fails ? 1 : 0;
})();
