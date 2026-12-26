// node shots.cjs <site|before> <out dir> <dark|light|both> <1440|390|320|all> name,name|all   pictures of every surface, and what is wider than the page
const R = require("path").join(__dirname, ".."), pp = require("../tests/node_modules/puppeteer-core"), fs = require("fs");
const [, , src, out, theme, width, names] = process.argv, base = "file:///" + R + "/" + (src === "before" ? "before" : "site/geoguessr") + "/";
const z = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync(R + "/shots/" + out, { recursive: true });
const play = (p, wrong = 1) => p.evaluate(w => { begin(); let n = 0; while (live()) { if (n++ < w) answer(null); answer(Array.isArray(Q.right) && !Q.right.includes(Q.key) ? Q.right[0] : Q.key); if (live() && Q.ok) { clearTimeout(wait); ask(); } } }, wrong);
const seed = async p => {
  await p.goto(base + "learnable-states-germany.html"); await z(300); await play(p, 0);
  await p.goto(base + "learnable-cantons-switzerland.html"); await z(300); await play(p, 3);
  await p.goto(base + "learnable-states-usa.html"); await z(300); await play(p, 8);
  await p.evaluate(() => { const L = JSON.parse(localStorage["learn.log"] || "{}"), d = new Date(); for (let i = 1; i < 7; i++) L[new Date(d - i * 864e5).toLocaleDateString("sv")] = [12, 40, 0, 25, 60, 31][i - 1]; localStorage["learn.log"] = JSON.stringify(L); });
};
const ev = js => p => p.evaluate(js), ov = async p => { await seed(p); await p.goto(base + "learnable-overview.html"); await z(700); };
const q = n => async p => { await p.goto(base + `learnable-${n}.html`); await z(700); };
const click = s => p => p.evaluate(s => document.querySelector(s).click(), s);
const S = {
  ovmap: [ov], ovcard: [ov, ev(() => { [...document.querySelectorAll(innerWidth > 820 ? "#alabels button" : "#alist button")].find(b => /Germany/.test(b.textContent)).click(); })],
  ovlist: [ov, click("[data-v=list]")], ovsearch: [ov, p => p.type("#q", "ba")], ovnotes: [ov, p => p.hover("#me")],
  profile: [ov, click("#me")], points: [ov, click("#me"), click("[data-tip=ptip]")],
  profile2: [ov, click("#me"), ev(() => { document.querySelector("#profile").scrollTop = 620; })], profile3: [ov, click("#me"), ev(() => { document.querySelector("#profile").scrollTop = 1500; })],
  connect: [ov, click("#me"), click(".synced .btn")], lang: [ov, click("#lang")], patch: [async p => { await p.goto(base + "patch-notes.html"); }],
  share: [ov, click("#me"), click("#jshare"), () => z(900)],
  home: [seed, q("states-germany")], area: [q("states-germany"), async p => { const r = await p.evaluate(() => { const b = document.querySelector("#map").getBoundingClientRect(); return [b.left + b.width * .56, b.top + b.height * .78]; }); await p.mouse.click(...r); }],
  pick: [seed, q("states-germany"), click("#go")], ask: [q("states-germany"), ev(() => begin())],
  right: [q("states-germany"), ev(() => { begin(); for (let i = 0; i < 4; i++) { answer(Q.key); clearTimeout(wait); ask(); } answer(Q.key); clearTimeout(wait); })],
  wrong: [q("states-germany"), ev(() => { begin(); for (let i = 0; i < 4; i++) { answer(Q.key); clearTimeout(wait); ask(); } answer(KS.find(k => k !== Q.key && !Q.solved.has(k))); })],
  name: [q("states-germany"), ev(() => { setType(typesOf(L).find(t => t && t !== type) || type); begin(); })],
  namewrong: [q("states-germany"), ev(() => { setType(typesOf(L).find(t => t && t !== type) || type); begin(); answer(KS.find(k => k !== Q.key)); })],
  result: [q("states-germany"), p => play(p, 3)], perfect: [q("cantons-switzerland"), p => play(p, 0)], road: [q("states-germany"), click("#vMap")],
  teach: [q("states-germany"), click("#learn")], teach2: [q("states-germany"), click("#learn"), click("#tn")], teach3: [q("states-germany"), click("#learn"), click("#tn"), click("#ty")],
  signs: [q("highway-signs-usa"), ev(() => begin())], signshome: [q("highway-signs-usa")], roads: [q("highways-usa")], roadsask: [q("highways-usa"), ev(() => begin())],
  codes: [q("phone-codes-brazil")], codesask: [q("phone-codes-brazil"), ev(() => begin())], world: [q("world")], plates: [q("plates-world"), ev(() => begin())],
  lines: [q("road-lines-world"), click("#go")], bollards: [q("bollards-world"), click("#learn")],
  ar: [q("phone-codes-argentina")], ararea: [q("phone-codes-argentina"), click(".fams button")], arpick: [q("phone-codes-argentina"), click("#go")], arask: [q("phone-codes-argentina"), ev(() => begin())],
  arteach: [q("phone-codes-argentina"), click("#learn")], arteach2: [q("phone-codes-argentina"), click("#learn"), click("#tn"), click("#tn"), click("#tn")],
  vnprov: [q("provinces-vietnam")], japan: [q("prefectures-japan")],
  look: [q("poles-world"), click("#learn"), click("#tn"), ev(() => { document.querySelector(".trow img")?.click(); })],
  duel: [q("states-germany"), click("#go"), ev(() => { document.querySelector("#plive")?.click(); })],
};
module.exports = { S };
(async () => {
  const b = await pp.launch(require(R + "/tests/browser.js")), jobs = [];
  for (const n of names === "all" ? Object.keys(S) : names.split(",")) for (const t of theme === "both" ? ["dark", "light"] : [theme]) for (const w of width === "all" ? [1440, 390] : [+width]) jobs.push([n, t, w]);
  const run = async () => { while (jobs.length) {
    const [n, t, w] = jobs.shift(), c = await b.createBrowserContext(), p = await c.newPage(); p.on("pageerror", e => console.log(n, t, w, "ERROR", e.message.slice(0, 200))); p.on("dialog", d => d.dismiss()); await p.evaluateOnNewDocument(a => { window.SYNC_API = a; }, process.env.SYNC || "http://127.0.0.1:9");
    await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: t }]); await p.setViewport({ width: w, height: w > 820 ? 900 : w === 320 ? 640 : 844, hasTouch: w < 821, isMobile: w < 821 });
    try { for (const f of S[n]) { await f(p); await z(450); } await z(700); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) console.log(n, t, w, "WIDER by", o); if (process.env.AUDIT) for (const x of await p.evaluate("(" + fs.readFileSync(R + "/tools/audit.js", "utf8").replace(/^\/\/.*\n/, "").trim() + ")()")) console.log(n, t, w, x); await p.screenshot({ path: `${R}/shots/${out}/${n}-${w}-${t}.png` }); } catch (e) { console.log(n, t, w, "FAILED", e.message.slice(0, 200)); }
    await c.close(); } };
  await Promise.all([run(), run()]); await b.close();
})();
