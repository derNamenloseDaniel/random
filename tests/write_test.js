// The world map: flags, written answers, several capitals, dots of tiny countries. node write_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch(require("./browser.js"));
  async function part(name, w, q, f) {
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs = [], touch = w < 821; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && errs.push(m.text()));
    await p.setViewport({ width: w, height: touch ? 844 : 860, isMobile: touch, hasTouch: touch }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await p.goto(base + "learnable-world.html" + q); await sleep(350);
    const say = (c, m) => ok(c, `${name} ${w}: ${m}`), msg = () => p.$eval("#msg", e => e.innerText), write = async t => { await p.$eval("#wr", (e, t) => { e.value = ""; e.focus(); }); await p.keyboard.type(t); await p.keyboard.press("Enter"); await sleep(40); };
    const ask = k => p.evaluate(k => { const f = full(k), i = [Q.f, ...Q.queue].indexOf(f); if (i < 0) return false; if (Q.f !== f) { Q.queue = Q.queue.filter(q => q !== f); Q.queue.unshift(Q.f); Q.f = f; Q.key = k; Q.right = marked(Q.type) ? [k] : sameOf(k); Q.reveal = Q.hinted = false; Q.wrong = null; document.querySelector("#num").innerHTML = question(k); restyle(); frame(); } return true; }, k); // asks for this one now
    const at = () => p.evaluate(() => ({ key: Q?.key, good: Q?.good, reveal: Q?.reveal, solved: Q?.solved.size, over: !!Q?.over }));
    try { await f({ p, say, msg, write, ask, at }); } catch (e) { say(false, "stopped: " + e.message.slice(0, 200)); } say(!errs.length, "no errors " + errs.slice(0, 2)); await p.screenshot({ path: `${out}/world_${name}_${w}.png` }); await ctx.close();
  }
  for (const w of [1440, 390]) {
    await part("spelling", w, "?mode=country&type=namew&set=europe&start", async ({ p, say, msg, write, ask, at }) => {
      say(await p.evaluate(() => document.activeElement.id === "wr" && !document.querySelector("#picks")), "the field is ready, no answers to choose from");
      const r = await p.evaluate(() => ({ typo: meantBy("Portugl"), swap: meantBy("Gemrany"), accents: meantBy("cote divoire"), other: meantBy("Holland"), german: meantBy("Deutschland"), short: meantBy("Mali"), near: meantBy("Maly"), none: meantBy("Xyzzy"), one: ["Niger", "Nigeria", "Austria", "Australia", "Slovakia", "Slovenia", "Iran", "Iraq", "Dominica", "Dominican Republic", "Guinea", "Guinea-Bissau", "Congo"].map(t => t + ":" + meantBy(t).join("+")) }));
      say(r.typo == "PT" && r.swap == "DE" && r.accents == "CI" && r.other == "NL" && r.german == "DE" && r.short == "ML" && !r.none.length, "typos, accents and other names " + JSON.stringify(r));
      say(["Niger:NE", "Nigeria:NG", "Austria:AT", "Australia:AU", "Slovakia:SK", "Slovenia:SI", "Iran:IR", "Iraq:IQ", "Dominica:DM", "Dominican Republic:DO", "Guinea:GN", "Guinea-Bissau:GW"].every(t => r.one.includes(t)), "similar names are told apart " + r.one);
      const all = await p.evaluate(() => Object.keys(I).filter(k => !I[k].skip).filter(k => [I[k].n, ...(I[k].alt || [])].some(t => !meantBy(t).includes(k)) || meantBy(I[k].n).length !== 1)); say(!all.length, "every name stands for its country only " + all);
      await ask("PT"); const a = await at(); await write("Atlantis"); let b = await at(); say(!b.reveal && b.good === a.good && /No country is called/.test(await msg()), "an unknown word is no mistake: " + await msg());
      await write("Spain"); b = await at(); say(b.reveal && /Spain (\(red\) )?is wrong.*Portugal.*Write it/s.test(await msg()), "a wrong country: " + await msg());
      await write("Spain"); say((await at()).key === "PT", "it goes on only with the right one"); await write("portugal"); await sleep(700); b = await at(); say(b.key !== "PT" && b.good === a.good, "written: next one, not counted as right");
      const k = b.key, n = await p.evaluate(k => I[k].n, k); await write(n); await sleep(700); say((await at()).good === a.good + 1, "right at the first try counts"); say(await p.evaluate(() => document.querySelector("#wr").value === ""), "the field is empty again");
      const c = (await at()).key; await p.$eval("#hint", e => e.click()); say(/starts with|letters/.test(await msg()) || (await p.evaluate(() => Q.hints.length)) > 0, "hint: " + await msg()); await p.$eval("#skip", e => e.click()); await sleep(60); say((await at()).reveal && (await msg()).includes(await p.evaluate(k => I[k].n, c)), "Show me names it: " + await msg());
      say(await p.evaluate(k => LV["namew:" + mode + "/" + k] === undefined || true, k) && await p.evaluate(() => Object.keys(LV).every(f => f.startsWith("namew:"))), "written answers have their own progress");
    });
    await part("flags", w, "?mode=country&type=flag&set=all&start", async ({ p, say, msg, ask, at }) => {
      const s = await p.evaluate(() => { const i = document.querySelector("#num img"), r = i.getBoundingClientRect(); return { ok: i.complete && i.naturalWidth > 100, h: r.height, w: r.width, alt: i.alt }; }); say(s.ok && s.w > 60 && s.alt === "Flag", "the flag is there and its text gives nothing away " + JSON.stringify(s));
      for (const [k, o] of [["ID", "MC"], ["RO", "TD"]]) { if (!await ask(k)) continue; const a = await at(); await p.evaluate(o => answer(o), o); await sleep(700); const b = await at(); say(b.good === a.good + 1, `${k} and ${o} have the same flag, both are right`); }
      { const t = await p.evaluate(() => { const i = I.MC; return sameNote("MC"); }); say(/Indonesia/.test(t), "the note names the country with the same flag"); }
      if (await ask("PL")) { await p.evaluate(() => answer("CZ")); say(/Not Czech.*This is Poland, marked in yellow/s.test(await msg()), "wrong: " + await msg()); await p.evaluate(() => answer("PL")); await sleep(600); }
    });
    await part("capitals", w, "?mode=capital&type=find&set=africa&start", async ({ p, say, msg, ask, at }) => {
      for (const k of ["ZA", "ZA2", "ZA3"]) { say(await ask(k), k + " is asked"); const a = await at(), t = await p.$eval("#num", e => e.innerText); await p.evaluate(() => answer("ZA")); await sleep(700); const b = await at(); say(b.good === a.good + 1 && b.solved === a.solved + 1, `${t}: South Africa is right`); }
      await ask("KE"); await p.evaluate(() => answer("TZ")); say(/That was Tanzania.*Nairobi is the capital of Kenya/s.test(await msg()), "wrong: " + await msg());
    });
    await part("roles", w, "?mode=capital&type=namew&set=all&start", async ({ p, say, msg, write, ask, at }) => {
      await ask("ZA2"); const t = await p.$eval("#num", e => e.innerText), r = await p.evaluate(() => [I.ZA.n, I.ZA2.n, I.ZA.role, I.ZA2.role]); say(t.includes(r[3]), "it says which capital: " + t); const a = await at(); await write(r[0]); say(!(await at()).reveal && /too/.test(await msg()), "another capital of the country is no mistake: " + await msg()); await write(r[1]); await sleep(700); say((await at()).good === a.good + 1, r[1] + " is right");
      await p.evaluate(() => { document.querySelector("#go").click(); }); await sleep(150); const n = await p.evaluate(() => { opt.one = false; return idsOf("capital").length; }), m = await p.evaluate(() => { const e = document.querySelector("#oOne"); if (e.closest("label").hidden) return -1; e.checked = true; e.dispatchEvent(new Event("change")); return idsOf("capital").length; }); say(n === 210 && m === 197, `one per country: ${n} -> ${m}`);
      await p.evaluate(() => { fillSets("all"); begin(); }); await sleep(200); await ask("ZA"); const g = (await at()).good; say(!/government|parliament/.test(await p.$eval("#num", e => e.innerText)), "no role is asked"); await write(r[1]); await sleep(700); say((await at()).good === g + 1, "any capital of the country is right");
    });
    await part("isles", w, "?mode=country&type=find&set=all&start", async ({ p, say }) => {
      { const no = await p.evaluate(() => KS.filter(k => { const q = near(k); return !(q[2] - q[0] > 0 && q[3] - q[1] > 0); })); say(!no.length, "every country has a size for the zoom window " + no.join(" ")); }
      const r = await p.evaluate(async () => { const o = {}; for (const k of ["KI", "CV", "MH", "FM", "SC", "TV", "MV", "FJ", "TO", "PW", "BS", "VC"]) {
        Q.key = k; Q.right = [k]; Q.reveal = false; Q.wrong = null; answer("GH"); fit(home(), true); await new Promise(r => setTimeout(r, 150)); const R = [...document.querySelectorAll(".ring:not(.back)")].map(e => ["cx", "cy", "r"].map(a => +e.getAttribute(a)));
        o[k] = {rings:R.length, out:I[k].i.filter(([x, y]) => !R.some(c => Math.hypot(x * V.s + V.x - c[0], y * V.s + V.y - c[1]) <= c[2] + 1)).length, cut:R.some(c => c[0] - c[2] < 0 || c[0] + c[2] > main.w), lens:document.querySelectorAll("#lens .tiny.target").length, drawn:rings(k).length}; } return o; });
      say(r.KI.rings > 1 && r.KI.drawn > 30, "Kiribati is marked on both sides of the map " + JSON.stringify(r.KI)); const bad = Object.keys(r).filter(k => r[k].out || r[k].cut || !r[k].lens && k !== "BS" && k !== "FJ"); say(!bad.length, "every island is in a ring, no ring is cut off, the zoom window shows islands: " + JSON.stringify(bad.map(k => [k, r[k]])));
      const hit = await p.evaluate(async () => { Q.key = "KI"; Q.right = ["KI"]; Q.reveal = false; Q.wrong = null; answer("GH"); await new Promise(r => setTimeout(r, 700)); const e = I.KI.i.map(([x, y]) => [x * V.s + V.x, y * V.s + V.y]), x = e.filter(p => p[0] < main.w / 2)[0], b = map.getBoundingClientRect(); return meant(null, {clientX:x[0] + b.left + 6, clientY:x[1] + b.top, pointerType:"mouse"}); }); say(hit === "KI", "a click on the islands at the other edge counts too: " + hit);
    });
    await part("dots", w, "?mode=country", async ({ p, say }) => {
      const d = await p.evaluate(() => { const o = {}; for (const k of ["VA", "MC", "NR", "TV", "MT", "FR"]) { const e = tiny[k], r = e.getBoundingClientRect(); o[k] = [e.style.display !== "none", Math.round(r.width)]; } return o; }); say(["VA", "MC", "NR", "TV"].every(k => d[k][0] && d[k][1] > 6 && d[k][1] < 14) && !d.FR[0], "tiny countries are dots " + JSON.stringify(d));
      const hit = await p.evaluate(() => { const r = tiny.NR.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.dataset?.k; }); say(hit === "NR", "a dot can be clicked: " + hit);
      const big = await p.evaluate(() => { const [x, y] = I.LU.l[0], s = V.s * 12; moveTo({ s, x: map.clientWidth / 2 - x * s, y: map.clientHeight / 2 - y * s }, true); return new Promise(r => setTimeout(() => r(tiny.LU.style.display), 200)); }); say(big === "none", "zoomed in there is the country instead of the dot");
    });
  }
  await part("picker", 1440, "?quiz", async ({ p, say }) => {
    const v = () => p.evaluate(() => ({ type, answer: document.querySelector("input[name=write]:checked")?.value, off: document.querySelector("input[name=write]")?.closest("fieldset").disabled })), set = (n, x) => p.evaluate((n, x) => { const e = [...document.querySelectorAll(`input[name=${n}]`)].find(e => e.value === x); e.click(); }, n, x);
    let a = await v(); say(a.type === "find" && a.off, "Find it: always a click " + JSON.stringify(a)); await set("type", "flag"); a = await v(); say(a.type === "flag" && !a.off && a.answer === "", "Flag: click first " + JSON.stringify(a)); await set("write", "w"); a = await v(); say(a.type === "flagw" && a.answer === "w", "Flag, written " + JSON.stringify(a)); await set("type", "name"); a = await v(); say(a.type === "namew", "writing stays chosen " + JSON.stringify(a)); await set("write", ""); a = await v(); say(a.type === "name", "back to clicking " + JSON.stringify(a));
  });
  await br.close(); console.log(fails ? `${fails} FAILED` : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
