// "Teach me" remembers the chapter. node chap_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4]; let f = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) f++; }, z = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const br = await pp.launch(require("./browser.js"));
  const run = async (W, w) => {
    const n = `${W} ${w}`, c = await br.createBrowserContext(), er = [], url = base + `learnable-phone-codes-${W}.html`;
    const page = async (q = "") => { const p = await c.newPage(); p.on("pageerror", e => er.push(e.message)); await p.setViewport({ width: w, height: 844 }); await p.goto(url + q); await z(350); return p; };
    const lab = p => p.$eval("#learn", e => e.innerText.replace(/\s+/g, " ").trim()), at = p => p.evaluate(() => [...document.querySelectorAll("[data-go]")].findIndex(e => e.classList.contains("is")));
    const row = p => p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), a = q("#learn"), b = q("#go"); return Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 8 && document.documentElement.scrollWidth <= innerWidth && a.height < 50; });
    const still = async p => { let a = ""; for (let i = 0; i < 40; i++) { const b = await p.evaluate(() => { const r = document.querySelector("#tx").getBoundingClientRect(); return r.left + "," + r.top; }); if (b === a) return; a = b; await z(40); } }; // the dialog glides to its place
    let p = await page(); ok(await lab(p) === "Teach me", `${n}: first visit: ${await lab(p)}`); await p.click("#learn"); await z(400); ok(await at(p) === 0, "  starts at step 1");
    const S = await p.evaluate(() => C.lesson.map(s => s.read || s.first ? "" : s.keys || s.all === 2 || s.road ? " (2 digits)" : " (3 digits)")), first = { "": 0, " (2 digits)": S.indexOf(" (2 digits)"), " (3 digits)": S.indexOf(" (3 digits)") }, intro = await p.evaluate(() => C.lesson.findIndex(s => s.about)); let read = false; const bad = []; // the introduction to 3 digits is only the start until someone went past it
    for (let i = 0; i < S.length; i++) { // leave on every step in turn, by x, Esc or closing the tab
      await p.evaluate(i => document.querySelectorAll("[data-go]").item(i).click(), i); await z(200); if (i > intro && !read) { read = true; first[" (3 digits)"]++; } const how = i % 3;
      if (how === 0) { await still(p); await p.click("#tx"); await z(120); } else if (how === 1) { await p.keyboard.press("Escape"); await z(120); } else { await p.close(); p = await page(); }
      const l = await lab(p), r = await row(p); await p.click("#learn"); await z(250); const g = await at(p); if (l !== "Teach me" + S[i] || g !== first[S[i]] || !r) bad.push([i + 1, l, g + 1, r]);
    }
    ok(!bad.length, `${n}: label and start are right after leaving on each of the ${S.length} steps ${JSON.stringify(bad)}`); console.log("     " + S.map((s, i) => `${i + 1}:${s.trim() || "-"}`).join(" "));
    await p.evaluate(i => document.querySelectorAll("[data-go]").item(i).click(), first[" (2 digits)"] + 1); await z(200); await p.click("#tx"); await z(200); await p.screenshot({ path: `${out}/st_${W}_${w}.png`, clip: { x: 0, y: 0, width: w, height: 120 } });
    await p.reload(); await z(300); ok(await lab(p) === "Teach me (2 digits)", "  survives a reload"); await p.close();
    p = await page("?teach"); ok(await at(p) === first[" (2 digits)"], `${n}: ?teach link starts at the same chapter`); await p.click("#tx"); await z(150);
    const bad2 = []; for (const [v, l] of [[[9, 0, "35"], " (3 digits)"], [[4, 0, null], " (2 digits)"], [["x"], ""], [0, ""], [null, ""], [99, " (3 digits)"]]) { await p.evaluate(v => store.set("step", v), v); await p.goto(url); await z(200); if (await lab(p) !== "Teach me" + l) bad2.push([v, await lab(p)]); }
    ok(!bad2.length, `${n}: steps saved by the version before still work ${JSON.stringify(bad2)}`); ok(!er.length, `${n} no errors ${er.slice(0, 2)}`); await c.close();
  };
  try { (await Promise.allSettled([run("argentina", 1440), run("vietnam", 1440), run("argentina", 390), run("vietnam", 360)])).forEach(r => r.status === "rejected" && ok(false, r.reason.stack.slice(0, 500))); } finally { await br.close(); }
  console.log(f ? f + " FAILED" : "ALL PASSED");
})();
