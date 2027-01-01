// Mentions: every name, code and road that is marked in a text leads to a place on the map, is drawn while it is pointed at, and leaves nothing behind.
// node mention_test.js <puppeteer> <base url> <outdir> [part of the page names, comma separated]
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], only = (process.argv[5] || "").split(",").filter(Boolean), sleep = ms => new Promise(r => setTimeout(r, ms));
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../geoguessr");
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const pages = fs.readdirSync(dir).filter(f => /^learnable-/.test(f) && fs.readFileSync(path.join(dir, f), "utf8").includes("learn/mentions.js") && (!only.length || only.some(o => f.includes(o))));
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const open = async (f, w = 1366, h = 840) => { const p = await (await br.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); await p.setViewport({width:w, height:h, hasTouch:w < 500, isMobile:w < 500}); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]); await p.goto(base + f); await p.bringToFront(); await sleep(300); return p; }; // to the front: Chrome draws nothing in a window it takes for hidden
  const every = async f => {
    const n = f.replace(/learnable-|\.html/g, ""), p = await open(f);
    const r = await p.evaluate(async () => { // every text of the panel, for the items of every layer (at most 130 each)
      const bad = [], kinds = {}; let count = 0, items = 0; const fake = (e, t) => e.dispatchEvent(new PointerEvent(t, {bubbles:true, pointerType:"mouse"}));
      const tryAll = (box, what) => { for (const e of box.querySelectorAll("[data-ref]")) {
        count++; const k = e.className.match(/ref-(\w)/)?.[1] || "group", v = {...V}, name = e.textContent.trim().slice(0, 40); kinds[k] = (kinds[k] || 0) + 1;
        try {
          fake(e, "pointerover"); paint(); const g = document.querySelector("#map .spots"), a = map.getBoundingClientRect(), m = [...g.querySelectorAll("path,circle")].filter(q => { const b = q.getBBox(); return b.width + b.height > 0; });
          const view = m.some(q => { const b = q.getBoundingClientRect(); return b.right > a.left && b.left < a.right && b.bottom > a.top && b.top < a.bottom; }); if (!view) bad.push([what, name, m.length ? "out of view" : "nothing drawn"]); if ([...g.querySelectorAll("text")].some(t => !t.textContent || /undefined|NaN/.test(t.outerHTML))) bad.push([what, name, "label"]);
        } catch (x) { bad.push([what, name, x.message]); }
        fake(document.body, "pointerover"); refs.moved(); V = v; if (document.querySelector("#map .spots, .ref.on, #stage.spot")) bad.push([what, name, "left behind"]);
      } };
      for (const l of C.layers) { if (l.id !== mode) setLayer(l.id); const step = Math.max(1, Math.ceil(KS.length / 130)); for (const [i, k] of KS.entries()) { if (i % step) continue; items++; show(k); tryAll(document.querySelector("#info"), l.id + "/" + k); } show(null); }
      const d = document.querySelector("#read"); if (d) tryAll(d, "intro"); return {bad, kinds, count, items};
    });
    ok(!r.bad.length, `${n}: ${r.count} mentions of ${r.items} items ${JSON.stringify(r.kinds)} ${JSON.stringify(r.bad.slice(0, 6))}${r.bad.length > 6 ? " of " + r.bad.length : ""}`); ok(!p.errs.length, `${n}: no errors ${p.errs.slice(0, 3)}`); await p.close();
  };
  const vietnam = async () => { // the province made of two, since 2025
    const p = await open("learnable-provinces-vietnam.html"), at = t => p.evaluate(t => { const e = [...document.querySelectorAll("#info .ref")].find(e => e.textContent.startsWith(t)); if (!e) return null; e.scrollIntoView({block:"nearest"}); const r = e.getClientRects()[0]; return [r.x + r.width / 2, r.y + r.height / 2]; /* a name may go over two lines */ }, t);
    await p.evaluate(() => { setLayer("province"); pin("DL"); }); await sleep(150); const view = () => p.evaluate(() => [V.x, V.y, V.s].map(v => v.toFixed(2)).join()), v0 = await view();
    for (const [t, kind] of [["Tuy Hòa", "town"], ["Buôn Ma Thuột", "town"], ["Phú Yên", "area"], ["Đắk Lắk", "area"]]) {
      const q = await at(t); if (!q) { ok(false, "not marked: " + t); continue; } await p.mouse.move(...q); await sleep(120);
      const r = await p.evaluate(() => { const g = document.querySelector("#map .spots"), d = g?.querySelector(".sp-a")?.getAttribute("d"); return g && {text:g.querySelector("text").textContent, town:!!g.querySelector(".sp-d"), old:Object.values(D.layers.old.items).find(v => v.d === d)?.n, panel:document.querySelector("#info strong").textContent}; });
      ok(r && r.text === t && r.town === (kind === "town") && (kind === "town" || r.old === t) && r.panel === "Đắk Lắk", `Since 2025, ${t}: ${JSON.stringify(r)}`); await p.screenshot({path:`${out}/mention_${kind}_${t.normalize("NFD").replace(/[^a-zA-Z]/g, "")}.png`});
    }
    await p.mouse.move(700, 830); await sleep(300); ok(await view() === v0 && !await p.$("#map .spots"), "the map is as before");
    await p.evaluate(() => { const b = VIEW; moveTo(fitted([b[0], b[1], b[0] + 120, b[1] + 90]), true); }); await sleep(200); const v1 = await view(); await p.mouse.move(...await at("Tuy Hòa")); await sleep(200); const v2 = await view(); await p.mouse.move(700, 830); await sleep(400); ok(v2 !== v1 && await view() === v1, "a place out of view: the map moves there and back"); await p.close();
  };
  const quiz = async () => { // nothing is given away while a question is open. The zoom decides how many towns there are
    const p = await open("learnable-provinces-vietnam.html"), towns = () => p.evaluate(() => { const o = new Set(SMALL.filter(c => c[3] < 60 && !CITIES.some(q => q[0] === c[0])).map(c => c[0])); return [...document.querySelectorAll("#map text.town")].filter(e => e.getClientRects().length && e.style.visibility !== "hidden" && o.has(e.textContent)).length; }), zoom = async in2 => { await p.evaluate(i => moveTo(fitted(i ? [VIEW[0], VIEW[1], VIEW[2], (VIEW[1] + VIEW[3]) / 2] : undefined), true), in2); for (let i = 0, n = -1, m; i < 20 && (m = await towns(), m !== n || i < 2); i++) { n = m; await sleep(200); } return towns(); };
    for (const road of [false, true]) { await p.evaluate(r => setRoad(r), road); const a = await zoom(false), b = await zoom(true); ok(a < 4 && b > a + 5, `${road ? "road map" : "province map"}: ${a} small towns, ${b} on the northern half ${await p.evaluate(() => document.visibilityState)}`); await p.screenshot({path:`${out}/mention_towns_${road ? "road" : "area"}.png`}); } ok(!await p.$("#oBig"), "no option for it"); await p.evaluate(() => setRoad(false));
    await p.evaluate(() => { fillSets("all"); begin(); }); await sleep(300); ok(await p.$$eval("#panel [data-ref]", l => l.filter(e => e.offsetParent && !e.closest("#more,#read")).length) === 0, "quiz: no mention in view"); await p.close();
  };
  const phone = async () => {
    const p = await open("learnable-provinces-vietnam.html", 390, 800); await p.evaluate(() => { setLayer("province"); pin("DL"); }); await sleep(200); const e = await p.evaluateHandle(() => [...document.querySelectorAll("#info .ref")].find(e => e.textContent.startsWith("Đắk Lắk"))); await e.evaluate(e => e.scrollIntoView({block:"center"})); await sleep(150); await e.tap(); await sleep(400);
    const r = await p.evaluate(() => { const g = document.querySelector("#map .spots .sp-l"); if (!g) return null; const b = g.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; }); ok(r, "phone: a tap shows it, in view"); await p.screenshot({path:`${out}/mention_phone.png`}); await e.tap(); await sleep(150); ok(!await p.$("#map .spots"), "phone: a second tap takes it away"); await p.close();
  };
  const photo = async f => { // the code and the town below an example photo can be pointed at, on the pages with the older map, too
    const n = f.replace(/learnable-|\.html/g, ""), p = await open(f); await p.evaluate(() => document.querySelectorAll("#read,#read details").forEach(e => { e.open = true; })); await sleep(100);
    const cs = await p.$$("#read figcaption"), bad = [], names = []; for (const c of cs) { const rs = await c.$$(".ref"); if (!rs.length && !await c.evaluate(e => !!e.closest(".shots") && !e.textContent.split(/, | and /).some(w => Object.values(window.LEARN_PLACES || {}).some(o => o && typeof o === "object" && w.trim() in o)))) bad.push("nothing to point at"); /* a row of photos may say what to look at instead of where */ for (const e of rs) {
      await e.evaluate(e => e.scrollIntoView({block:"center"})); const t = await e.evaluate(e => e.textContent), v0 = await p.evaluate(() => JSON.stringify(V)); names.push(t); await e.hover(); await sleep(80); if (!await p.evaluate(() => document.querySelector(".ref.on") && [...document.querySelectorAll("#map .spots path,#map .spots circle,#map .sp-r,#map .sp-a,#map .sp-l")].some(q => { const b = q.getBoundingClientRect(), m = map.getBoundingClientRect(); return b.width + b.height > 0 && b.right > m.left && b.left < m.right && b.bottom > m.top && b.top < m.bottom; }))) bad.push(t + ": not on the map");
      if (rs.at(-1) === e) await p.screenshot({path:`${out}/photo_${n}.png`}); await p.mouse.move(600, 20); await sleep(500); if (await p.evaluate(v => !!document.querySelector(".ref.on,#map .sp-r,#map .sp-a,#map .sp-l") || JSON.stringify(V) !== v, v0)) bad.push(t + ": left behind"); } }
    ok(!bad.length, `${n}: example photo, ${names} ${bad}`); ok(!p.errs.length, `${n}: no errors ${p.errs.slice(0, 3)}`); await p.close();
  };
  const rows = async f => { // lesson: every town a row is named after can be pointed at, and "Also" adds only what the name does not say
    const n = f.replace(/learnable-|\.html/g, ""), p = await open(f), r = await p.evaluate(async () => {
      const bad = [], fake = (e, t) => e.dispatchEvent(new PointerEvent(t, {bubbles:true, pointerType:"mouse"})), say = m => bad.push(m); let count = 0; document.querySelector("#learn").click(); const slides = document.querySelectorAll("#teach [data-go]").length;
      for (let i = 0; i < slides; i++) { document.querySelectorAll("#teach [data-go]")[i].click(); await new Promise(r => setTimeout(r, 40)); if (L.ask !== "number" || roads) continue;
        for (const row of document.querySelectorAll('#teach [data-row^="i:"]')) { const k = row.dataset.row.slice(2), e = row.querySelector("strong") || row.querySelector("span"); if (!e || row.matches(".wn")) continue; const refsIn = [...e.querySelectorAll(".ref")];
          for (const c of placesIn(k)) { count++; const q = refsIn.find(q => q.textContent === c[0]); if (!q) { say(`${k}: ${c[0]} not marked`); continue; } fake(q, "pointerover"); if (!document.querySelector("#map .spots .sp-d")) say(`${k}: ${c[0]} not on the map`); fake(document.body, "pointerover"); }
          const also = (hintOf(k) || "").match(/^Also ([^.]*)/)?.[1]; if (also) for (const t of I[k].n.split(", ")) if (also.includes(t)) say(`${k}: ${t} twice`); } }
      return {bad, count}; }); await p.screenshot({path:`${out}/rows_${n}.png`});
    ok((r.count > 5 || /france|sweden|slovenia|lithuania|latvia|croatia|greece|portugal|ghana|namibia|colombia|bolivia|guatemala|panama|bangladesh|nepal|bhutan|georgia|jordan|kazakhstan|kyrgyzstan/.test(n)) /* only zones, hardly a town */ && !r.bad.length, `${n}: ${r.count} towns in the rows of the lesson ${JSON.stringify(r.bad.slice(0, 6))}`); ok(!p.errs.length, `${n}: no errors in the lesson ${p.errs.slice(0, 3)}`); await p.close();
  };
  const photos = fs.readdirSync(dir).filter(f => /^learnable-/.test(f) && fs.readFileSync(path.join(dir, f), "utf8").includes("<figcaption>") && (!only.length || only.some(o => f.includes(o))));
  const jobs = [...pages.filter(f => /phone-codes/.test(f)).map(f => () => rows(f)), ...photos.map(f => () => photo(f)), ...pages.map(f => () => every(f)), ...(pages.some(f => f.includes("provinces-vietnam")) ? [vietnam, quiz, phone] : [])];
  await Promise.all((process.env.CHROME ? [0] : [0, 1, 2, 3]).map(async () => { for (let j; j = jobs.shift();) await j().catch(e => ok(false, "stopped: " + e.message.slice(0, 300))); }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
