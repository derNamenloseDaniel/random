// "Teach me" remembers the chapter. node chap_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4]; let f = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) f++; }, z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const run = async (W, w) => {
    const n = `${W} ${w}`, c = await br.createBrowserContext(), er = [], url = base + `learnable-phone-codes-${W}.html`;
    const page = async (q = "") => { const p = await c.newPage(); p.on("pageerror", e => er.push(e.message)); await p.setViewport({ width: w, height: 844 }); await p.goto(url + q); await z(350); return p; };
    const lab = p => p.$eval("#learn", e => e.innerText.replace(/\s+/g, " ").trim()), at = p => p.evaluate(() => [...document.querySelectorAll("[data-go]")].findIndex(e => e.classList.contains("is")));
    const row = p => p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), a = q("#learn"), b = q("header"); /* "Play a quiz" stands in the panel */ return a.top >= b.top && a.bottom <= b.bottom && document.documentElement.scrollWidth <= innerWidth && a.height < 50; });
    const told = s => w < 560 ? "Teach me" : "Teach me" + s; // a phone has no room for (xx), map-quiz.css
    const still = async p => { let a = ""; for (let i = 0; i < 40; i++) { const b = await p.evaluate(() => { const r = document.querySelector("#tx").getBoundingClientRect(); return r.left + "," + r.top; }); if (b === a) return; a = b; await z(40); } }; // the dialog glides to its place
    let p = await page(); ok(await lab(p) === "Teach me", `${n}: first visit: ${await lab(p)}`); await p.click("#learn"); await z(400); ok(await at(p) === 0, "  starts at step 1");
    const S = await p.evaluate(() => C.lesson.map(s => s.read || s.first ? "" : s.keys || s.all === 2 || s.road ? " (xx)" : " (xxx)")), first = { "": 0, " (xx)": S.indexOf(" (xx)"), " (xxx)": S.indexOf(" (xxx)") }, intro = await p.evaluate(() => C.lesson.findIndex(s => s.about)); let read = false; const bad = []; // the introduction to 3 digits is only the start until someone went past it
    for (let i = 0; i < S.length; i++) { // leave on every step in turn, by x, Esc or closing the tab
      await p.evaluate(i => document.querySelectorAll("[data-go]").item(i).click(), i); await z(200); if (i > intro && !read) { read = true; first[" (xxx)"]++; } const how = i % 3;
      if (how === 0) { await still(p); await p.click("#tx"); await z(120); } else if (how === 1) { await p.keyboard.press("Escape"); await z(120); } else { await p.close(); p = await page(); }
      const l = await lab(p), r = await row(p); await p.click("#learn"); await z(250); const g = await at(p); if (l !== told(S[i]) || g !== first[S[i]] || !r) bad.push([i + 1, l, g + 1, r]);
    }
    ok(!bad.length, `${n}: label and start are right after leaving on each of the ${S.length} steps ${JSON.stringify(bad)}`); console.log("     " + S.map((s, i) => `${i + 1}:${s.trim() || "-"}`).join(" "));
    await p.evaluate(i => document.querySelectorAll("[data-go]").item(i).click(), first[" (xx)"] + 1); await z(200); await p.click("#tx"); await z(200); await p.screenshot({ path: `${out}/st_${W}_${w}.png`, clip: { x: 0, y: 0, width: w, height: 120 } });
    await p.reload(); await z(300); ok(await lab(p) === told(" (xx)") && await p.$eval("#learn small", e => e.textContent) === "(xx)", "  survives a reload"); await p.close();
    p = await page("?teach"); ok(await at(p) === first[" (xx)"], `${n}: ?teach link starts at the same chapter`); await p.click("#tx"); await z(150);
    const bad2 = []; for (const [v, l] of [[[9, 0, "35"], " (xxx)"], [[4, 0, null], " (xx)"], [["x"], ""], [0, ""], [null, ""], [99, " (xxx)"]]) { await p.evaluate(v => store.set("step", v), v); await p.goto(url); await z(200); if (await lab(p) !== told(l)) bad2.push([v, await lab(p)]); }
    ok(!bad2.length, `${n}: steps saved by the version before still work ${JSON.stringify(bad2)}`); ok(!er.length, `${n} no errors ${er.slice(0, 2)}`); await c.close();
  };
  try { (await Promise.allSettled([run("argentina", 1440), run("vietnam", 1440), run("argentina", 390), run("vietnam", 360)])).forEach(r => r.status === "rejected" && ok(false, r.reason.stack.slice(0, 500))); } finally { await br.close(); }
  console.log(f ? f + " FAILED" : "ALL PASSED");
})();
