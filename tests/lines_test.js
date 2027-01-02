// Road lines of the world: three answers, only Street View countries at first, the panel, the drawings. The special lines: clue_test.js. node lines_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), b = process.argv[3], out = process.argv[4], z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js")); let fails = 0;
  const run = async (name, size, lang, f) => {
    const c = await br.createBrowserContext(), p = await c.newPage(), bad = [], ok = (v, t) => { if (!v) bad.push(t); }; p.on("pageerror", e => bad.push(e.message));
    await p.setViewport({width:size[0], height:size[1], isMobile:size[0] < 500, hasTouch:size[0] < 500}); await p.evaluateOnNewDocument(l => Object.defineProperty(navigator, "languages", {get:() => [l]}), lang);
    try { await p.goto(b + (lang === "de" ? "de/" : "") + "learnable-road-lines-world.html"); await z(400); await f(p, ok); } catch (e) { bad.push(e.message); }
    if (bad.length) { fails++; await p.screenshot({path:`${out}/lines_${name.replace(/\W+/g, "_")}.png`}).catch(() => 0); } console.log(bad.length ? `FAIL ${name}: ${bad.join(" | ").slice(0, 900)}` : `ok ${name}`); await c.close();
  };
  await Promise.all([
    run("colors", [1300, 800], "en", async (p, ok) => {
      const r = await p.evaluate(() => { const o = [], n = idsOf("mid", "two").length; if (n !== 102 || !document.querySelector("#panel").innerText.includes("0 of 102")) o.push("asks " + n); for (const [k, s] of Object.entries({NO:"Y", SE:"W", US:"Y", JP:"B", FI:"B", ZA:"W", KE:"Y", AU:"W", CL:"B", IE:"W", TW:"Y"})) if (sideOf(k) !== s) o.push(k); const gray = k => tint(k).split(" ")[1] === "7%"; if (!gray("CN") || !gray("AX") || gray("DE")) o.push("gray countries"); opt.sv = false; if (idsOf("mid", "two").length !== 160 || gray("CN") || !gray("LY")) o.push("the whole world"); opt.sv = true;
        for (const k of KS) { show(k); const t = document.querySelector("#info").innerText; if (/undefined|null|NaN/.test(t) || I[k].m && !document.querySelector("#info .pic img")) o.push(k + ": panel " + t.slice(0, 60)); } show(null); return o; }); ok(!r.length, r.join(", "));
      const pics = await p.evaluate(async () => { const o = []; for (const u of new Set(Object.values(D.layers.mid.items).map(v => v.img).filter(Boolean))) { const e = new Image(); e.src = src(u); await e.decode().catch(() => o.push(u)); } return o; }); ok(!pics.length, "pictures " + pics);
      await p.evaluate(() => { fillSets("all"); begin(); }); await z(150); for (let i = 0; i < 12; i++) { const k = await p.evaluate(() => ({W:"ArrowLeft", Y:"ArrowRight", B:"ArrowDown"})[sideOf(Q.key)]); await p.keyboard.press(k); await z(60); } await z(800); ok(await p.evaluate(() => Q.solved.size === 12 && !Q.missed.size), "arrow keys answer");
      const w = await p.evaluate(() => { answer(["W", "Y", "B"].find(x => x !== sideOf(Q.key))); const g = [...document.querySelectorAll("#picks .right")]; return [Q.missed.size, g.length, g[0]?.dataset.p === sideOf(Q.key), document.querySelector("#msg").innerText]; }); ok(w[0] === 1 && w[1] === 1 && w[2] && /Click the green answer/.test(w[3]), "a wrong color " + w);
      const box = await p.$$eval("#picks button", e => e.map(q => q.getBoundingClientRect()).map(q => [q.left, q.right, q.top].map(Math.round))); ok(box.length === 3 && box[2][0] === box[0][0] && box[2][1] === box[1][1] && box[2][2] > box[0][2], "three buttons " + JSON.stringify(box));
    }),
    run("phone", [390, 844], "de", async (p, ok) => {
      for (const l of ["mid", "special"]) { await p.evaluate(l => { setLayer(l); fillSets("all"); begin(); }, l); await z(200); const r = await p.evaluate(() => ({head:document.querySelector("header").getBoundingClientRect().height, wide:document.documentElement.scrollWidth <= innerWidth, map:map.getBoundingClientRect().height})); ok(r.wide && r.map > 280 && r.head < 130 /* logo, title, buttons: as on every quiz */, l + " " + JSON.stringify(r)); await p.screenshot({path:`${out}/lines_phone_${l}.png`}); await p.evaluate(() => stop()); }
    })]);
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
