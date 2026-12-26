// After a wrong answer the picture of what was clicked stands beside the question, the box keeps its height, and in a part only its own countries are right. node pick_test.js <puppeteer> <base url> <outdir> [flags,parts,plates,kinds,lesson]
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], only = process.argv[5] || process.env.ONLY, sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; }, J = JSON.stringify;
(async () => {
  require("fs").mkdirSync(out, {recursive:true}); const br = await pp.launch(require("./browser.js")), SIZES = [[1366, 768], [390, 780], [320, 640]];
  async function open(page, w = 1366, h = 768, de) {
    const p = await (await br.createBrowserContext()).newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); await p.emulateMediaFeatures([{name:"prefers-reduced-motion", value:"reduce"}]); await p.setViewport({width:w, height:h, isMobile:w < 821, hasTouch:w < 821});
    if (de) await p.evaluateOnNewDocument(() => localStorage.setItem("learn.lang", "de")); await p.goto(base + (de ? "de/" : "") + "learnable-" + page + ".html"); await sleep(300); return p;
  }
  const start = (p, mode, type, set, key) => p.evaluate((mode, type, set, key) => { if (mode) setLayer(mode); setType(type || typesOf(L)[0]); fillSets(set || "all"); begin(); if (key) asks(key); }, mode, type, set, key);
  const put = p => p.evaluate(() => { window.asks = k => { const f = full(k); Q.queue = [f, ...Q.queue.filter(q => q !== f)]; Q.row = true; ask(); Q.row = false; }; }); // the next question is this one
  const see = p => p.evaluate(() => new Promise(r => setTimeout(r, 120)).then(() => {
    const e = document.querySelector("#num"), b = e.getBoundingClientRect(), own = [...e.querySelectorAll(":scope>.own")], pics = [...e.querySelectorAll("img,svg:not(.lk svg)")], m = document.querySelector("#msg"), small = [...e.querySelectorAll(":scope>small")].map(s => s.getBoundingClientRect());
    return {next:!own.length || own.length === 3 && own[1].textContent.endsWith(":") && own[1].nextElementSibling === own[2] && own[2].getBoundingClientRect().top >= own[1].getBoundingClientRect().bottom - 2, says:own[1]?.textContent || "", pic:own[2]?.getAttribute("src") || (own[2] ? "drawn" : ""), box:[b.top, b.height].map(Math.round) + "", picks:(r => r ? [r.top, r.height].map(Math.round) + "" : "")(document.querySelector("#picks")?.getBoundingClientRect()), msg:m.innerText, map:Math.round(document.querySelector("#stage").getBoundingClientRect().top), wide:document.documentElement.scrollWidth > innerWidth,
      out:[...e.querySelectorAll("small,img,svg,figcaption")].filter(x => !x.closest(".lk") || x.tagName === "IMG").filter(x => { const r = x.getBoundingClientRect(); return r.width < 3 || r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1; }).length, least:Math.min(...pics.map(x => { const r = x.getBoundingClientRect(); return Math.max(r.width, r.height); })), over:small.length === 2 && small[0].right > small[1].left && small[0].bottom > small[1].top && small[0].top < small[1].bottom || pics.some(x => { const r = x.getBoundingClientRect(); return small.some(s => s.bottom > r.top + 2 && s.left < r.right && s.right > r.left); }), right:Q ? [...Q.right] : [], yellow:[...new Set([...document.querySelectorAll("#view .r.target")].map(x => x.dataset.k))], open:Q?.reveal, key:Q?.key, asked:Q?.asked};
  }));
  const good = (a, b) => b.box === a.box && b.picks === a.picks && b.map === a.map && b.next /* the picture comes right after the colon */ && !b.out && !b.over && !b.wide, done = async (p, n) => { ok(!p.errs.length, `${n}: no errors ${p.errs}`); await p.browserContext().close(); };

  const jobs = {
    flags:async () => { for (const de of [false, true]) for (const [w, h] of SIZES) {
      const n = `flags ${w}${de ? " de" : ""}`, p = await open("world", w, h, de); await put(p); await start(p, "country", "flag", "europe", "MC"); const a = await see(p); ok(!a.says && J(a.right) === '["MC"]', `${n}: in Europe only Monaco is right ${a.right}`);
      await p.evaluate(() => answer("ID")); let b = await see(p); ok(!b.open && !b.says && b.asked === 0 && (de ? /Indonesien hat diese Flagge auch/ : /Indonesia has this flag too/).test(b.msg) && b.key === "MC", `${n}: Indonesia is no mistake and no answer: ${b.msg}`);
      await p.evaluate(() => answer("PL")); b = await see(p); ok(b.says === (de ? "Polen hat diese Flagge:" : "Poland has this flag:") && /\/pl\.webp$/.test(b.pic), `${n}: ${b.says} ${b.pic}`); ok(good(a, b) && b.least > 60, `${n}: nothing moves, all of it is in the box ${J([a.box, b.box, b.out, b.over, b.least])}`);
      const first = b.msg.split("\n")[0]; ok((de ? /^Nicht Polen\. Das ist Monaco, gelb markiert/ : /^Not Poland\. This is Monaco, marked in yellow/).test(first) && !/Indones/.test(first) && J(b.yellow) === '["MC"]', `${n}: only Monaco is named and yellow: ${first}`); await p.screenshot({path:`${out}/pick_${n.replace(/ /g, "_")}.png`});
      await p.evaluate(() => answer("AT")); b = await see(p); ok(/at\.webp$/.test(b.pic) && good(a, b), `${n}: another wrong one changes the picture ${b.says}`); await p.evaluate(() => answer("ID")); b = await see(p); ok(b.open && !b.says && b.box === a.box, `${n}: Indonesia does not go on, and its flag is the same: no second picture`);
      await p.evaluate(() => answer("MC")); b = await see(p); ok(!b.open && !b.says && b.box === a.box && b.key !== "MC", `${n}: the right one goes on, the box is clean`);
      const long = await p.evaluate(() => { const bad = []; asks("CH"); for (const k of KS) if (I[k].img && k !== "CH") { beside(k, "CH"); const e = document.querySelector("#num"), b = e.getBoundingClientRect(), i = [...e.querySelectorAll("img")].map(x => x.getBoundingClientRect()), s = [...e.querySelectorAll("small")].map(x => x.getBoundingClientRect()); if (s[0].right > s[1].left && s[0].top < s[1].bottom - 1 && s[1].top < s[0].bottom - 1 || s[1].left < b.left || s[1].bottom > i[1].top + 1 || i[1].bottom > b.bottom) bad.push(I[k].n); } return bad; });
      ok(!long.length, `${n}: every name fits above its flag ${long.slice(0, 5)}`); await done(p, n);
    } },
    parts:async () => {
      const p = await open("world"); await put(p); await start(p, "country", "flag", "all", "MC"); let b = await see(p); ok(b.right.includes("ID") && b.right.includes("MC"), "whole world: both are right " + b.right); await p.evaluate(() => answer("PL")); b = await see(p); ok(/These are Indonesia and Monaco/.test(b.msg), "whole world: both are named: " + b.msg);
      await p.evaluate(() => { stop(); fillSets("africa"); begin(); asks("TD"); }); b = await see(p); ok(J(b.right) === '["TD"]', "Africa: only Chad, not Romania");
      const strange = await p.evaluate(() => { const bad = []; for (const g of Object.keys(L.groups)) { stop(); fillSets(g); begin(); for (const f of [...Q.keys]) { asks(keyOf(f)); if (Q.right.some(k => I[k].g !== g)) bad.push(g + " " + Q.key); } } return bad; }); ok(!strange.length, "every flag of every continent: only countries of it are right " + strange);
      await p.evaluate(() => { stop(); setId = "europe"; begin(["country/MC", "country/FR"], false, "europe"); asks("MC"); }); b = await see(p); ok(J(b.right) === '["MC"]', "what was missed in Europe is still only Europe");
      await p.evaluate(() => { stop(); setType("flagw"); fillSets("europe"); begin(); asks("RO"); document.querySelector("#wr").value = "Italy"; wrote("Italy"); }); b = await see(p); ok(/Italy has this flag/.test(b.says) && /it\.webp$/.test(b.pic), "written: the flag of the wrong name " + b.says);
      await p.evaluate(() => { stop(); setType("name"); fillSets("europe"); begin(); }); await p.evaluate(() => answer(Q.options.find(k => k !== Q.key))); b = await see(p); ok(!b.says && await p.evaluate(() => !!document.querySelector("#view .r.bad")), "Name it: no picture, the wrong one is red on the map"); await done(p, "parts");
    },
    plates:async () => { for (const de of [false, true]) for (const [w, h] of SIZES) {
      const n = `plates ${w}${de ? " de" : ""}`, p = await open("plates-world", w, h, de); await put(p); await start(p, "plate", "", "all", "blue"); const a = await see(p); await p.evaluate(() => answer("BR")); let b = await see(p);
      ok(b.says === (de ? "Brasilien hat das hier:" : "Brazil has this one:") && /plate-bluebar/.test(b.pic) && good(a, b), `${n}: ${b.says} ${b.pic} ${J([a.box, b.box, b.out, b.over])}`); await p.screenshot({path:`${out}/pick_${n.replace(/ /g, "_")}.png`});
      await p.evaluate(() => { asks("redlines"); answer("PL"); }); b = await see(p); ok(!b.says && b.open, `${n}: Poland has none here, so there is no line`);
      const near = await p.evaluate(() => ["yellowright", "yellow"].map(k => pictureOf("AR", k)?.[1].match(/plate-\w+/)[0])); ok(near[0] === "plate-bluebar", `${n}: of several the closest one ${near}`);
      await p.evaluate(() => { asks("blue"); answer(null); }); b = await see(p); ok(b.open && !b.says && b.box === a.box, `${n}: Show me: nothing beside it`); await done(p, n);
    } },
    kinds:async () => { // every map that asks with pictures: the first wrong places that have one
      const all = [["bollards-world", "easy", "DE", "pl", /\/de\.svg/], ["bollards-world", "hard"], ["poles-world", "easy"], ["poles-world", "hard"], ["road-lines-world", "special"], ["writing-world", "script"], ["writing-world", "letter"], ["writing-world", "street"], ["plates-world", "both"], ["pairs-world", "asia", "ID", "myidPlblocks2", /blocks3/], ["highway-signs-usa", "sign"], ["highway-signs-canada", "sign"], ["pole-plates-japan", "plate"], ["pole-plates-japan", "guy"], ["poles-india", "top"], ["poles-india", "body"], ["poles-indonesia", "top"], ["poles-indonesia", "paint"], ["languages-india", "all"], ["clues-india", "clue"], ["clues-indonesia", "clue"], ["road-letters-spain", "n"], ["states-usa", "state", "", "", null, "flag"], ["states-usa", "state", "", "", null, "shape"]];
      const one = async ([page, mode, pick, key, pic, type]) => { for (const de of [false, true]) for (const [w, h] of de ? SIZES.slice(0, 2) : SIZES) {
        const n = `${page} ${mode}${type ? " " + type : ""} ${w}${de ? " de" : ""}`, p = await open(page, w, h, de); await put(p); await start(p, mode, type, "all", key); const bad = []; let count = 0, last = null;
        for (let i = 0; i < (key ? 1 : 5); i++) {
          const a = await see(p), k = await p.evaluate(k => { k ||= (Q.options || KS).filter(k => !Q.right.includes(k) && !Q.right.includes(I[k].t) && !L.also?.[Q.key]?.includes(k)).sort(() => Math.random() - .5).find(k => pictureOf(k, Q.key)); if (k) answer(k); return k; }, pick); if (!k) { await p.evaluate(() => { answer(null); answer(Q.right[0]); }); continue; }
          const b = await see(p); count++; last = b; if (!b.says || !b.pic || de !== / (hat|haben) (das hier|diese Flagge|diesen Umriss):$/.test(b.says) || !good(a, b) || b.least < 40 || pic && !pic.test(b.pic)) bad.push(J([a.key, k, a.box, b.box, a.picks, b.picks, b.out, b.over, b.least, b.pic.slice(0, 60)])); if (i === 0) await p.screenshot({path:`${out}/pick_${n.replace(/ /g, "_")}.png`}); await p.evaluate(() => answer(Q.type === "two" ? sideOf(Q.key) : Q.right[0]));
        }
        ok(count && !bad.length, `${n}: ${count} wrong ones with their picture, nothing moves. ${last?.says} ${bad.slice(0, 3)}`); await done(p, n);
      } };
      for (let i = 0; i < all.length; i += 4) await Promise.all(all.slice(i, i + 4).map(a => one(a).catch(e => ok(false, a[0] + " stopped: " + e.message.slice(0, 200)))));
    },
    lesson:async () => { for (const [w, h] of [[1366, 768], [390, 780]]) {
      const n = `lesson ${w}`, p = await open("bollards-world", w, h); await p.click("#learn"); await sleep(300); await p.evaluate(async () => { for (let i = 0; i < 20 && !document.querySelector("#ty:not([hidden])"); i++) { document.querySelector("#tn")?.click(); await new Promise(r => setTimeout(r, 60)); } document.querySelector("#ty").click(); }); await sleep(500);
      const box = () => p.$eval("#num", e => { const r = e.getBoundingClientRect(); return [r.top, r.height].map(Math.round) + ""; }), a = await box(); await p.evaluate(() => { const t = lesson.test; lesson.click(KS.find(k => lesson.on.has(k) && !t.right.includes(k) && pictureOf(k, t.key)), {pointerType:"mouse", detail:1, clientX:0, clientY:0}); }); await sleep(200);
      const s = await p.$eval("#num", e => e.querySelectorAll(".own").length); ok(s === 3 && await box() === a, `${n}: the wrong one is beside it there too, nothing moves ${s} ${a} ${await box()}`); await done(p, n);
    } }
  };
  for (const j in jobs) if (!only || only.split(",").includes(j)) await jobs[j]().catch(e => ok(false, `${j} stopped: ${e.message.slice(0, 300)}`));
  await br.close(); console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
})();
