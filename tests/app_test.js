// The site as an app on a phone (learn/app.js, NAV.app in learn/nav.js): who is asked, when, how often, what the row in the menu does, what stands in the manifests.
// node app_test.js <puppeteer> <base url> <outdir>
const [, , lib, from, out] = process.argv, pp = require(lib), path = require("path"), fs = require("fs"), z = ms => new Promise(r => setTimeout(r, ms)), G = path.join(__dirname, "../geoguessr"); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36", FIREFOX = "Mozilla/5.0 (Android 14; Mobile; rv:130.0) Gecko/130.0 Firefox/130.0", WEBVIEW = ANDROID.replace("Pixel 8", "Pixel 8; wv"), IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1", INAPP = IPHONE.replace(/ Version.*/, " Mobile/15E148");
(async () => {
  const base = await require("./serve.js")(from), br = await pp.launch(require("./browser.js")), OV = "learnable-overview.html", MAP = "learnable-states-germany.html";
  const open = async (f, { ua = ANDROID, w = 390, h = 844, lang = "en", app = false, said = null, phone = true } = {}) => {
    const p = await (await br.createBrowserContext()).newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); await p.setUserAgent(ua); await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone });
    await p.evaluateOnNewDocument((l, said, app) => {
      window.SYNC_API = "http://127.0.0.1:9"; if (app) { const m = window.matchMedia.bind(window); window.matchMedia = q => /display-mode/.test(q) ? { matches: true, addEventListener() {} } : m(q); }
      try { if (!localStorage.seeded) { localStorage.seeded = 1; localStorage["learn.lang"] = l; localStorage["learn.tip"] = 1; if (said) localStorage["learn.app"] = said; } } catch {}
    }, lang, said, app);
    await p.goto(`${base}/${lang === "de" ? "de/" : ""}${f}`, { waitUntil: "load" }); await p.waitForFunction(() => document.querySelector("#navb"), { timeout: 15000 }); return p;
  };
  const offer = (p, outcome) => p.evaluate(o => { const e = new Event("beforeinstallprompt", { cancelable: true }); window.asked = 0; e.prompt = async () => { window.asked++; }; e.userChoice = Promise.resolve({ outcome: o }); window.dispatchEvent(e); return e.defaultPrevented; }, outcome);
  const win = p => p.evaluate(() => { const d = document.querySelector("#app[open]"); if (!d) return null; const r = d.getBoundingClientRect(), i = d.querySelector("img"); return { t: d.querySelector("h2").textContent, b: [...d.querySelectorAll("[data-a]")].map(b => b.dataset.a).join(), steps: d.querySelectorAll(".asteps li").length, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && d.scrollHeight <= d.clientHeight + 1, pic: i.complete && i.naturalWidth > 0, small: [...d.querySelectorAll("button")].some(b => b.offsetHeight < 44 || b.scrollWidth > b.clientWidth) }; });
  const soon = async (p, ms = 6000) => { for (let t = 0; t < ms; t += 200) { const w = await win(p); if (w) return w; await z(200); } return null; }, said = p => p.evaluate(() => localStorage.getItem("learn.app")), press = (p, k) => p.click(`#app [data-a=${k}]`);
  const row = async p => { await p.click("#navb"); await p.waitForSelector("#nmenu[open]"); const r = await p.evaluate(() => !!document.querySelector("#nmenu [data-nav=app]")?.checkVisibility()); return r; };
  const shot = async (p, n) => { await z(500); await p.screenshot({ path: path.join(out, `app_${n}.png`) }); };
  try {
    /* 1. the manifests: every picture is there and as large as it says, the start page opens */
    for (const [f, start, lang] of [["app.webmanifest", "./", "en"], ["app-de.webmanifest", "./de/", "de"]]) {
      const m = JSON.parse(fs.readFileSync(path.join(G, f), "utf8")), bad = m.icons.filter(i => { const b = fs.readFileSync(path.join(G, i.src)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` !== i.sizes; });
      ok(!bad.length && m.start_url === start && m.lang === lang && m.display === "standalone" && m.icons.some(i => i.sizes === "192x192") && m.icons.some(i => i.sizes === "512x512" && i.purpose === "maskable"), `${f}: pictures, start and language`);
      const p = await open(OV, { lang }), l = await p.evaluate(async () => { const o = {}; for (const r of ["manifest", "apple-touch-icon"]) { const e = document.querySelector(`link[rel=${r}]`); o[r] = e && (await fetch(e.href)).status; o[r + "-at"] = e?.href.split("/").pop(); } return o; }); ok(l.manifest === 200 && l["apple-touch-icon"] === 200 && l["manifest-at"] === f, `${lang}: the page names its manifest and its icon ${JSON.stringify(l)}`); await p.close();
    }
    /* 2. Android: nothing before the browser allows it, then once, and the row stays */
    for (const lang of ["en", "de"]) {
      const p = await open(OV, { lang }); ok(!await soon(p, 3000), `${lang} Android: no question before it can be answered with one tap`); ok(await offer(p, "dismissed"), `${lang}: the browser does not ask by itself`);
      const w = await soon(p); ok(w && w.b === "get,stay" && !w.steps && w.in && w.pic && !w.small, `${lang} Android: the question ${JSON.stringify(w)}`); await shot(p, `android_${lang}`); await press(p, "stay"); ok(await said(p) === "no" && !await win(p), `${lang}: stays in the browser`);
      await p.reload({ waitUntil: "load" }); await offer(p, "accepted"); ok(!await soon(p, 4000), `${lang}: never asked again`); ok(await row(p), `${lang}: the row is in the menu`); await shot(p, `menu_${lang}`); await p.click("#nmenu [data-nav=app]"); const v = await soon(p); ok(v && v.b === "get,stay", `${lang}: the row opens the window`);
      await press(p, "get"); await z(300); ok(await p.evaluate(() => window.asked) === 1 && await said(p) === "got" && !await win(p), `${lang}: one tap installs`); ok(!await row(p), `${lang}: installed, no row any more`); ok(!p.er.length, `${lang}: no error ${p.er}`); await p.close();
    }
    { const p = await open(OV); await offer(p, "dismissed"); await soon(p); await press(p, "get"); await z(300); ok(await said(p) === "no" && await p.evaluate(() => window.asked) === 1, "said no to the browser: not asked again"); await p.close(); }
    /* 3. the iPhone: steps, at once */
    for (const lang of ["en", "de"]) for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) { const p = await open(OV, { ua: IPHONE, lang, w, h }), d = await soon(p); ok(d && d.b === "stay" && d.steps === 2 && d.in && d.pic && !d.small, `${lang} iPhone ${w}x${h}: two steps ${JSON.stringify(d)}`); await shot(p, `iphone_${lang}_${w}`); await press(p, "stay"); ok(await row(p), `${lang} ${w}: the row is in the menu`); await p.close(); }
    /* 4. in the app */
    { const p = await open(OV, { ua: IPHONE, app: true }), d = await soon(p); ok(d && d.b === "bring,fresh" && d.in, `iPhone, in the app: bring the progress along? ${JSON.stringify(d)}`); await shot(p, "iphone_first"); await press(p, "bring"); await p.waitForSelector("#connect[open]", { timeout: 5000 }); ok(await said(p) === "got", "leads to the code"); await p.reload({ waitUntil: "load" }); ok(!await soon(p, 3500), "asked only once"); ok(!await row(p), "no row in the app itself"); await p.close(); }
    { const p = await open(OV, { app: true }); ok(!await soon(p, 3500) && await said(p) === "got" && !await row(p), "Android, in the app: no question, no row"); await p.close(); }
    /* 5. nobody else */
    for (const [n, o, r] of [["computer", { phone: false, w: 1366, h: 800, ua: ANDROID.replace(/\(Linux.*?\)/, "(Windows NT 10.0; Win64; x64)").replace("Mobile ", "") }, false], ["tablet", { w: 820, h: 1180 }, false], ["inside another app, Android", { ua: WEBVIEW }, false], ["inside another app, iPhone", { ua: INAPP }, false], ["Firefox", { ua: FIREFOX }, true], ["already installed", { said: "got" }, false]]) {
      const p = await open(OV, o); ok(!await soon(p, 2600), `${n}: not asked`); const has = await p.evaluate(() => NAV.groups().some(g => g.rows.some(r => r[0] === "app"))); ok(has === r, `${n}: ${r ? "has" : "has no"} row`); if (n === "Firefox") { await row(p); await p.click("#nmenu [data-nav=app]"); const d = await soon(p); ok(d && d.steps === 2 && d.b === "stay", "Firefox: steps"); } await p.close();
    }
    /* 6. a quiz page: never a question, the row leads to the start page and opens the window there */
    { const p = await open(MAP, { ua: IPHONE }); ok(!await soon(p, 3500), "no question on a map"); ok(await row(p), "a map has the row, too"); await p.click("#nmenu [data-nav=app]"); await p.waitForFunction(() => /overview/.test(location.pathname) && document.querySelector("#app[open]"), { timeout: 15000 }).then(() => ok(true, "the row leads to the window"), () => ok(false, "the row leads to the window")); await p.close(); }
    { const p = await open(OV, { ua: IPHONE }); await p.click("#navb"); await p.waitForSelector("#nmenu[open]"); ok(!await soon(p, 3500), "not asked while the menu is open"); await p.close(); }
  } catch (e) { ok(false, "stopped: " + (e.stack || e)); }
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
