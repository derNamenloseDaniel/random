// Every place and code a hint names is marked, on the map, and lights up when pointed at. node refs_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4]; let f = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) f++; }, z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const run = async (W, w, h, road) => {
    const n = `${W} ${w} ${road ? "road" : "code"}`, c = await br.createBrowserContext(), p = await c.newPage(), er = [], touch = w < 821; p.on("pageerror", e => er.push(e.message));
    await p.setViewport({ width: w, height: h, hasTouch: touch, isMobile: touch }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await p.goto(base + `learnable-phone-codes-${W}.html?mode=2&view=${road ? "road" : "code"}`); await z(300);
    await p.evaluate(() => {
      const inMap = r => { const m = map.getBoundingClientRect(); return r.width > 0 && r.left >= m.left - 1 && r.right <= m.right + 1 && r.top >= m.top - 1 && r.bottom <= m.bottom + 1; };
      window.missing = sel => [...document.querySelectorAll(sel + " .ref-c")].filter(e => { // towns without a dot and a name on the map
        const [, x, y] = e.dataset.ref.split("|").map(Number), M = view.getScreenCTM(), X = x * M.a + M.e, Y = y * M.d + M.f, near = [...view.querySelectorAll("circle")].some(q => { const b = q.getBoundingClientRect(); return Math.hypot((b.left + b.right) / 2 - X, (b.top + b.bottom) / 2 - Y) < Math.max(4, M.a * .7); });
        const names = [e.textContent, e.dataset.ref.split("|")[3], C.short?.[e.dataset.ref.split("|")[3]]]; return !near || ![...view.querySelectorAll("text")].some(t => names.includes(t.textContent) && inMap(t.getBoundingClientRect())); }).map(e => e.textContent);
      window.plain = sel => { const o = []; for (const e of document.querySelectorAll(sel)) { const q = e.cloneNode(true); q.querySelectorAll(".ref,.badge,b.code,table").forEach(r => r.replaceWith("_")); for (const m of q.textContent.matchAll(/(?<=[\p{L},;:)_] )[\p{Lu}][\p{L}]+|\[|\]/gu)) o.push(m[0]); } return o; };
      window.spotOk = e => { const code = refs.code(), on = e.classList.contains("on") && (!code || code === e.dataset.ref.slice(2)), t = code ? [...view.querySelectorAll(`.lab[data-of="${code}"]:not(.four)`)].filter(q => inMap(q.getBoundingClientRect())) : [...view.querySelectorAll(".sp-t")], s = [...view.querySelectorAll(code ? (lesson ? ".halo" : ".hl") : ".sp-r,.sp-a,.sp-l")].filter(q => !code || q.getAttribute("d") === REG[mode][code].d), /* one code: looks like its area, see same_test.js */ M = map.getBoundingClientRect(), vis = s.some(q => { const b = q.getBoundingClientRect(); return b.right > M.left + 8 && b.left < M.right - 8 && b.bottom > M.top + 8 && b.top < M.bottom - 8; });
        const twice = !code && t.length && t.some(q => [...view.querySelectorAll("text:not(.sp-t)")].some(o => o.textContent === q.textContent && o.style.visibility !== "hidden")); const flat = [...view.querySelectorAll(".sp-a")].some(q => getComputedStyle(q).display === "none" || getComputedStyle(q).fill === "none"); return !on ? "not on" : flat ? "no fill" : !vis ? "nothing in view" : !t.length || !t.every(q => inMap(q.getBoundingClientRect())) ? "name not in view" : twice ? "name twice" : ""; };
    });
    const leaveAt = async () => { if (touch) await p.evaluate(() => document.body.dispatchEvent(new PointerEvent("click", { bubbles: true, pointerType: "touch" }))); else await p.mouse.move(700, 24); };
    const all = async (sel, where, bad) => { // points at every reference in turn
      const es = await p.$$(sel + " .ref"); for (const e of es) {
        if (!await e.evaluate(e => e.getClientRects().length > 0)) continue; await e.evaluate(e => e.scrollIntoView({ block: "center" })); const v0 = await p.evaluate(() => JSON.stringify(V)); const r = await e.evaluate(e => { const b = e.getClientRects()[0]; return b && [b.left + b.width / 2, b.top + b.height / 2]; });
        if (!r) { bad.push(`${where} text replaced while pointing, connected: ${await e.evaluate(e => e.isConnected)}, before: ${last}`); return; } last = await e.evaluate(e => e.textContent);
        if (touch) await p.touchscreen.tap(...r); else await p.mouse.move(...r); const s = await e.evaluate(e => spotOk(e)); if (s) bad.push(`${where} ${await e.evaluate(e => e.textContent)}: ${s}`); done++;
        await leaveAt(); if (await p.evaluate(v => JSON.stringify(V) !== v, v0)) { await z(200); if (await p.evaluate(v => { const a = JSON.parse(v); return Math.abs(a.s - V.s) > .01 || Math.abs(a.x - V.x) > 1 || Math.abs(a.y - V.y) > 1; }, v0)) bad.push(`${where} view does not come back after ${await e.evaluate(e => e.textContent)} ${v0} ${await p.evaluate(() => JSON.stringify(V))}`); }
        const lit = () => p.evaluate(() => [...document.querySelectorAll(".sp-r,.sp-a,.sp-l,.sp-t,.ref.on,#stage.aside")].map(e => (e.getAttribute("class") || "") + " " + e.textContent.slice(0, 12))), l = await lit(); if (l.length) { await z(300); bad.push(`${where} stays lit after ${last}: ${l.slice(0, 3)}; a moment later: ${(await lit()).slice(0, 3)}`); } }
    };
    let last = "", done = 0; const gone = [], bad = [], words = {}; const note = (l, w) => l.forEach(x => (words[x] ||= []).push(w));
    // border tour
    const count = await p.evaluate(() => GEO.borders[2].length);
    for (let i = 0; i < count; i++) {
      const id = await p.evaluate(i => { openG = true; openGuide(i, GEO.borders[2], null); return guide.a + "|" + guide.b; }, i); await z(25);
      const m = await p.evaluate(() => missing("#info .hook")); if (m.length) gone.push(id + " " + m); note(await p.evaluate(() => plain("#info .hook,#info details p,#info details .ways")), id); await all("#info", id, bad);
      if (id === "11|34" && !road) { await leaveAt(); await p.screenshot({ path: `${out}/ref_${W}_${w}_guide.png` }); const e = (await p.$$("#info .hook .ref"))[1]; const r = await e.evaluate(e => { const b = e.getClientRects()[0]; return [b.left + b.width / 2, b.top + b.height / 2]; }); if (touch) await p.touchscreen.tap(...r); else await p.mouse.move(...r); await p.screenshot({ path: `${out}/ref_${W}_${w}_hover.png` }); await leaveAt(); }
      if (id === "34|37" || id === "26|40") { const e = await p.$("#info .hook .ref-p"); if (e && !touch) { const r = await e.evaluate(e => { const b = e.getClientRects()[0]; return [b.left + b.width / 2, b.top + b.height / 2]; }); await p.mouse.move(...r); await p.screenshot({ path: `${out}/ref_${W}_${w}_${road ? "road" : "code"}_prov.png` }); await leaveAt(); } }
    }
    ok(!gone.length, `${n}: every town the ${count} border hints name is on the map ${JSON.stringify(gone)}`); ok(!bad.length && done > count, `${n}: ${done} references in the border tour light up ${JSON.stringify(bad.slice(0, 12))} ${bad.length}`);
    if (!touch) { // the next border is opened right after pointing: the map must not jump back to the one before
      const moves = await p.evaluate(async () => { const i = GEO.borders[2].findIndex(b => b.a + "|" + b.b === "35|38"), at = i < 0 ? 0 : i; let n = 0, wrong = []; for (const j of [at, at + 1, at + 2]) { openGuide(j, GEO.borders[2], null); for (const e of document.querySelectorAll("#info .ref")) { openGuide(j, GEO.borders[2], null); const q = [...document.querySelectorAll("#info .ref")].find(x => x.dataset.ref === e.dataset.ref), v = V.s; q.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })); const far = V.s !== v; document.body.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })); if (!far) continue; n++; openGuide(j ? j - 1 : j + 1, GEO.borders[2], null); const w = JSON.stringify(V); await new Promise(r => setTimeout(r, 220)); if (JSON.stringify(V) !== w) wrong.push(j + " " + e.textContent); if (n > 4) return [n, wrong]; } } return [n, wrong]; });
      ok(moves[0] > 0 && !moves[1].length, `${n}: opening the next border right after pointing keeps its view (${moves[0]} tried) ${JSON.stringify(moves[1])}`);
    }
    // explanations of the 3rd digit
    await p.evaluate(() => { endGuide(); setMode(3); fit(undefined, true); }); done = 0; bad.length = 0; gone.length = 0;
    const strange = await p.evaluate(() => Object.keys(D.r3).filter(k => { const t = tipFor(k), f = FAM[fam(k)].k && fam(k) !== k; if (!!t !== !!f) return true; const o = t.replace(/(\d{3}) to (\d{3})/g, (m, a, b) => k >= a && k <= b ? "" : m).match(/(?<!\d)\d{3}(?!\d)/g) || []; return t.length > 75 || o.filter(c => c !== k && !/^(381|386|389)$/.test(k) && !/ and /.test(t)).length > 2; }).concat(Object.keys(C.hints).filter(k => !D.r3[k])));
    ok(!strange.length, `${n}: every code of an explained family has a short hint of its own ${JSON.stringify(strange)}`);
    const heads = await p.evaluate(() => Object.keys(FAM).filter(k => FAM[k].k).map(k => Object.keys(D.r3).find(q => fam(q) === k)));
    for (const k of await p.evaluate(() => Object.keys(C.hints))) { const fam1 = heads.includes(k); if (road && !fam1) continue; await p.evaluate((k, o) => { openF = openP = o; pinned = k; show(null); show(k); }, k, fam1); await z(20);
      if (fam1) { const m = await p.evaluate(() => missing("#fk")); if (m.length) gone.push(k + " family " + m); note(await p.evaluate(() => plain("#fk .ways, #fk p")), k); await all("#fk", k + " family", bad); } await p.evaluate(k => { pinned = k; show(k); }, k); await z(20); note(await p.evaluate(() => plain("#info .hook")), k); { const m = await p.evaluate(() => missing("#info .hook")); if (m.length) gone.push(k + " " + m); } await all("#info .hook", k, bad); }
    if (W === "argentina" && !road) { await p.evaluate(() => { pinned = "345"; show(null); show("345"); }); await z(60); ok(await p.evaluate(() => !/34[1246789]/.test(document.querySelector("#info .hook").textContent)), `${n}: 345 talks about 345 only`); await p.screenshot({ path: `${out}/ref_${w}_345.png` }); }
    ok(!gone.length, `${n}: every town the 3-digit explanations name is on the map ${JSON.stringify(gone)}`);
    ok(!bad.length && done > 7, `${n}: ${done} references in the 3-digit explanations light up ${JSON.stringify(bad.slice(0, 12))}`); await p.evaluate(() => { pinned = null; show(null); });
    if (!road) { // the lesson
      await p.click("#learn"); await z(300); done = 0; bad.length = 0; gone.length = 0; const S = await p.evaluate(() => C.lesson.map(s => [!!(s.keys || s.zones), s.zones || [0]]));
      for (let i = 0; i < S.length; i++) if (S[i][0]) for (const zn of S[i][1]) for (let b = 0, steps = await p.evaluate(z => (FAM[z]?.steps || [0]).map(s => !!s.clean), zn); b < steps.length; b++) { // an area in steps: every step, the first one is the plain map without towns
        await p.evaluate((i, zn) => { document.querySelectorAll("[data-go]").item(i).click(); const t = zn && document.querySelector(`[data-zone="${zn}"]`); if (t && t.getAttribute("aria-pressed") !== "true") t.click(); }, i, zn); if (steps.length > 1) await p.evaluate(b => document.querySelector(`[data-bite="${b}"]`).click(), b); await z(450); const m = steps[b] ? [] : await p.evaluate(s => missing(s), b || w < 500 ? ".tbody > :not(.zone)" : ".tbody"); if (m.length) { gone.push(`slide ${i + 1} ${zn || ""}${b ? " step " + (b + 1) : ""}: ${m}`); await p.screenshot({ path: `${out}/ref_miss_${W}_${w}_${i + 1}_${zn}.png` }); } note(await p.evaluate(() => plain(".tbody p:not(.tmsg),.tbody .trow > span")), "slide " + (i + 1)); await all(b ? ".tbody .hook" : ".tbody", "slide " + (i + 1), bad);
      }
      ok(!gone.length, `${n}: every town the lesson names is on the map ${JSON.stringify(gone)}`); ok(!bad.length && done > 10, `${n}: ${done} references in the lesson light up ${JSON.stringify(bad.slice(0, 12))}`); await p.click("#tx"); await z(100);
      // after a miss in the quiz the sentence about the code works too
      await p.evaluate(() => { setMode(3); begin(); const k = Object.keys(D.r3).find(k => tipFor(k)); Q.key = k; Q.code = byKey[3][k][0]; answer(Object.keys(D.r3).find(x => x !== k)); }); await z(450); bad.length = 0; done = 0; await all("#msg", "quiz", bad); ok(done > 0 && !bad.length, `${n}: ${done} references after a miss in the quiz ${JSON.stringify(bad)}`);
    }
    if (W === "argentina" && !road) { // the family section: open at first, and it stays the way it was left
      await p.reload(); await z(300); await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await z(300); await p.evaluate(() => setMode(3)); // from here on without the helpers above
      const see = () => p.evaluate(() => { pinned = "345"; show(null); show("345"); return !!document.querySelector("#fk .ways") && view.querySelectorAll(".route:not(.back)").length === linesOf("34").filter(w => w.length > 1).length; }), a = await see(); await p.evaluate(() => document.querySelector("#fk .pat").click()); await z(60); const c = await see(); await p.reload(); await z(300); await p.evaluate(() => setMode(3)); const d = await see(); await p.evaluate(() => document.querySelector("#fk .pat").click()); await z(60);
      ok(!a && c && d && !await see(), `${n}: "Show pattern" is off at first, brings lines and text, and is remembered ${[a, c, d]}`); await p.evaluate(() => { pinned = null; show(null); fit(undefined, true); });
    }
    console.log(`     ${n}: names that are no reference: ${Object.entries(words).map(([k, v]) => `${k} (${[...new Set(v)].slice(0, 3)})`).join(", ") || "none"}`);
    ok(!words["["] && !words["]"], `${n}: no brackets left in the texts`); ok(!er.length, `${n}: no errors ${er.slice(0, 2)}`); await c.close();
  };
  const jobs = [["argentina", 1440, 900], ["argentina", 1440, 900, true], ["vietnam", 1440, 900], ["vietnam", 1440, 900, true], ["argentina", 390, 844], ["vietnam", 390, 844]];
  if (process.env.ONLY) jobs.splice(0, 9, ...jobs.filter(j => process.env.ONLY.split(",").includes(j[0] + j[1] + (j[3] ? "road" : ""))));
  const next = async () => { for (let j; j = jobs.shift();) await run(...j).catch(e => ok(false, j.join(" ") + " " + e.stack.slice(0, 400))); };
  try { await Promise.all([next(), next()]); } finally { await br.close(); }
  console.log(f ? f + " FAILED" : "ALL PASSED");
})();
