// Curve arrows of the world, the layer "All": three answers, sources, more than one type per country, the drawings, the photos. The other two layers: clue_test.js. node chevrons_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), b = process.argv[3], out = process.argv[4], z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js")); let fails = 0;
  const run = async (name, size, lang, f) => {
    const c = await br.createBrowserContext(), p = await c.newPage(), bad = [], ok = (v, t) => { if (!v) bad.push(t); }; p.on("pageerror", e => bad.push(e.message));
    await p.setViewport({width:size[0], height:size[1], isMobile:size[0] < 800, hasTouch:size[0] < 800}); await p.evaluateOnNewDocument(l => Object.defineProperty(navigator, "languages", {get:() => [l]}), lang);
    try { await p.goto(b + "learnable-chevrons-world.html?lang=" + lang); await z(400); await f(p, ok); } catch (e) { bad.push(e.message); }
    if (bad.length) { fails++; await p.screenshot({path:`${out}/chevrons_${name.replace(/\W+/g, "_")}.png`}).catch(() => 0); } console.log(bad.length ? `FAIL ${name}: ${bad.join(" | ").slice(0, 900)}` : `ok ${name}`); await c.close();
  };
  const phone = (w, h) => run("phone " + w, [w, h], "en", async (p, ok) => {
    for (const l of ["easy", "pairs", "all"]) {
      await p.evaluate(l => { setLayer(l); fillSets("all"); begin(); }, l); await z(250);
      const r = await p.evaluate(() => { const box = [...document.querySelectorAll("#picks button, #hint, #skip")].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()), hit = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
        return {wide:document.documentElement.scrollWidth <= innerWidth, map:map.getBoundingClientRect().height, small:box.filter(q => q.height < 30 || q.width < 30).length, over:box.some((a, i) => box.some((c, j) => j > i && hit(a, c))), off:box.some(q => q.left < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1)}; });
      ok(r.wide && r.map > 180 && !r.small && !r.over && !r.off, l + " " + JSON.stringify(r)); await p.evaluate(() => stop());
    }
  });
  await Promise.all([
    run("all", [1300, 800], "en", async (p, ok) => {
      await p.evaluate(() => setLayer("all")); await z(150);
      const r = await p.evaluate(() => { const o = [], ks = idsOf("all", "two"), n = ks.length; if (n !== 78) o.push("asks " + n); for (const [k, s] of Object.entries({NO:"Y", SE:"O", DK:"R", CL:"Y", AR:"R", BR:"Y", GB:"O", IE:"Y", FR:"O", DE:"R", CH:"O", AU:"O", NZ:"Y", ZA:"R", JP:"O", PH:"R", KH:"Y"})) if (sideOf(k) !== s) o.push(k); const gray = k => tint(k).split(" ")[1] === "7%"; if (!gray("BG") || !gray("KE") || gray("DE")) o.push("gray countries");
        for (const k of KS) { show(k); const e = document.querySelector("#info"), t = e.innerText, v = I[k]; if (/undefined|null|NaN/.test(t)) o.push(k + ": panel " + t.slice(0, 60)); if (v.m && (e.querySelectorAll(".pic img").length !== v.types.length || !e.querySelector('td a[href^="https://"]') || !L.marks[k])) o.push(k + ": pictures or source"); if (!v.m && !/unknown/.test(t)) o.push(k + ": gray, but says " + t.slice(0, 60)); } show(null); return o; }); ok(!r.length, r.join(", "));
      const pics = await p.evaluate(async () => { const o = [], us = new Set([...Object.values(D.layers).flatMap(l => Object.values(l.items)).flatMap(v => v.img ? [v.img, ...(v.pics || [])] : []), ...Object.values(LEARN_PHOTOS).flatMap(l => Object.values(l)).flat().map(p => p.f)]); for (const u of us) { const e = new Image(); e.src = src(u); await e.decode().catch(() => o.push(u)); } return [us.size, ...o]; }); ok(pics[0] > 70 && pics.length === 1, "pictures " + pics);
      const lost = await p.evaluate(() => Object.entries(LEARN_PHOTOS).flatMap(([l, o]) => Object.keys(o).filter(k => !D.layers[l].items[k]))); ok(!lost.length, "photos without a sign " + lost);
      await p.evaluate(() => { fillSets("all"); begin(); }); await z(150); for (let i = 0; i < 12; i++) { const k = await p.evaluate(() => ({Y:"ArrowLeft", R:"ArrowRight", O:"ArrowDown"})[sideOf(Q.key)]); await p.keyboard.press(k); await z(60); } await z(800); ok(await p.evaluate(() => Q.solved.size === 12 && !Q.missed.size), "arrow keys answer");
      const w = await p.evaluate(() => { answer(["Y", "R", "O"].find(x => x !== sideOf(Q.key))); const g = [...document.querySelectorAll("#picks .right")]; return [Q.missed.size, g.length, g[0]?.dataset.p === sideOf(Q.key), document.querySelector("#msg").innerText]; }); ok(w[0] === 1 && w[1] === 1 && w[2] && /Click the green answer/.test(w[3]), "a wrong color " + w);
    }),
    phone(320, 640), phone(390, 844), phone(768, 1024)]);
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
