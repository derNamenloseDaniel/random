// overview page: real clicks and keys. node over_test.js <puppeteer> <base url> <outdir>
const pp = require(process.argv[2]), base = process.argv[3], out = process.argv[4], sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const br = await pp.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new" });
  async function open(w, h, o = {}) {
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => m.type() === "error" && p.errs.push(m.text())); p.on("requestfailed", r => p.errs.push("failed " + r.url()));
    await p.setViewport({ width: w, height: h, isMobile: !!o.touch, hasTouch: !!o.touch }); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: o.dark ? "dark" : "light" }]);
    if (o.store) await p.evaluateOnNewDocument(s => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, o.store);
    if (o.patch) await p.evaluateOnNewDocument(o.patch); await p.goto(base + "learnable-overview.html"); await p.waitForFunction(() => document.body.dataset.ready, { timeout: 6000 }); await sleep(150); return p;
  }
  const txt = (p, s) => p.$eval(s, e => e.innerText.replace(/\n+/g, " | "));
  const now = Date.now(), old = now - 5 * 864e5, d = i => { const t = new Date(now - i * 864e5); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, 0)}-${String(t.getDate()).padStart(2, 0)}`; };
  const used = { "arcodes.levels": { 11: 5, 22: 3, 23: 3, 29: 4, 35: 3, 34: 2, 351: 3, 261: 1, 264: 3, 341: 3, 387: 3, 294: 2 }, "arcodes.seen": { 11: now, 22: now - 9 * 864e5, 23: now, 29: now, 35: now - 9 * 864e5, 34: now, 351: now, 261: now, 264: now, 341: now, 387: now, 294: old }, "vncodes.levels": { 24: 3, 28: 3, 23: 3, 25: 1 }, "vncodes.seen": { 24: now, 28: now, 23: now, 25: now }, "learn.log": { [d(0)]: 14, [d(1)]: 40, [d(3)]: 8, [d(6)]: 22 }, "learn.last": { map: "vietnam-phone", mode: 2 } };
  const jobs = [
    async () => {
      const p = await open(1280, 900); await p.screenshot({ path: out + "/ov_new.png", fullPage: true }); ok((await txt(p, "#today")).includes("New here?"), "new visitor: " + await txt(p, "#today")); ok(await p.$eval("#cats", e => e.hidden), "one category: no category bar");
      for (const [q, w] of [["0351 412-3456", "0351 | Córdoba | Argentina"], ["+84 236 3821", "0236 | Đà Nẵng"], ["+54 9 2901", "02901 | Ushuaia"], ["nha trang", "0258"], ["da nang", "0236"], ["cordoba", "0351"], ["viet", "+84 | Vietnam"], ["+8", "+84"], ["qqqq", "Nothing found"], ["028", "028"]]) { await p.$eval("#q", e => e.value = ""); await p.type("#q", q); const t = await txt(p, "#hits"); ok(t.includes(w), `search "${q}" -> ${t.slice(0, 110)}`); }
      await p.$eval("#q", e => e.value = ""); await p.type("#q", "nha trang"); await p.screenshot({ path: out + "/ov_search.png" }); await Promise.all([p.waitForNavigation(), p.keyboard.press("Enter")]); await sleep(500); ok(p.url().includes("vietnam") && (await txt(p, "#info")).includes("258"), "Enter opens Nha Trang on the Vietnam map"); await p.screenshot({ path: out + "/ov_to_vn.png" });
      await p.click("header a"); await sleep(500); ok(p.url().includes("overview"), "All maps goes back"); ok(!p.errs.length, "no errors " + p.errs); await p.close();
    },
    async () => {
      const p = await open(1280, 900, { store: used }); await p.screenshot({ path: out + "/ov_used.png", fullPage: true }); const t = await txt(p, "#today"); ok(t.includes("3 codes are due") && t.includes("Review Argentina, 2-digit (2)") && t.includes("Continue Vietnam, 2-digit") && t.includes("14 answers today"), "returning: " + t); ok((await txt(p, "#argentina-phone")).includes("5 of 13 learned, 2 due"), "card: " + await txt(p, "#argentina-phone"));
      await Promise.all([p.waitForNavigation(), p.click("#today .main")]); await sleep(500); ok(await p.evaluate(() => live() && Q.set === "due" && Q.keys.length === 2), "review button starts a round with the 2 due codes"); await p.goBack(); await sleep(500);
      p.once("dialog", x => x.accept()); await p.click("#reset"); await sleep(150); ok((await txt(p, "#today")).includes("New here?") && !await p.evaluate(() => localStorage["arcodes.levels"]), "delete progress"); ok(!p.errs.length, "no errors " + p.errs); await p.close();
    },
    async () => { const p = await open(390, 844, { touch: true, store: used }); await p.screenshot({ path: out + "/ov_phone.png", fullPage: true }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "phone: no sideways scroll"); await Promise.all([p.waitForNavigation(), p.tap("#vietnam-phone .lvl .btn")]); await sleep(500); ok(await p.evaluate(() => live()), "phone: card button starts a round"); await p.close(); },
    async () => { const p = await open(1280, 900, { dark: true, store: used }); await p.screenshot({ path: out + "/ov_dark.png", fullPage: true }); await p.close(); },
    async () => { // how it copes with many maps and categories (injected here only, not published)
      const p = await open(1280, 900, { store: used, patch: () => { let v; Object.defineProperty(window, "LEARN_CATALOG", { configurable: true, get: () => v, set: c => { v = c; c.categories.push({ id: "test", title: "Test category", what: "x", why: "y", steps: ["z"] }); for (let i = 0; i < 8; i++) c.maps.push({ ...c.maps[i % 2], cat: i % 2 ? "test" : "phone-codes", country: "Test " + i, place: ["Asia", "Europe", "Africa"][i % 3] }); } }); } });
      ok(!await p.$eval("#cats", e => e.hidden) && await p.$$eval("#cats a", e => e.length) === 2, "many maps: category bar appears"); await p.screenshot({ path: out + "/ov_many.png" }); await p.click('[data-place="Asia"]'); await sleep(80); const n = await p.$$eval(".card", e => e.length); ok(n > 1 && n < 10, "continent filter leaves " + n + " of 10"); ok(!p.errs.length, "no errors " + p.errs); await p.close();
    },
    async () => { const p = await br.newPage(); await p.goto(base + "index.html"); await sleep(800); ok(p.url().includes("learnable-overview"), "folder address leads to the overview"); await p.close(); },
    async () => { const p = await br.newPage(), e = []; p.on("pageerror", x => e.push(x.message)); await p.goto(base + "vietnam-provinces.html"); await sleep(300); await p.type("input", "da nang"); await sleep(150); ok(!e.length && (await p.evaluate(() => document.body.innerText)).includes("Đà Nẵng"), "old Vietnam page still works"); await p.close(); }];
  await Promise.all(jobs.map((j, i) => j().catch(e => { fails++; console.log("FAIL run", i, e.message); }))); await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
