// What a search engine finds, on the site as it is published (tools/move/new-site.js): every address of the sitemap keeps its address, its language and its title, names itself as canonical and shows what is in it.
// And people: for them nothing is different. node search_test.js <puppeteer> <base url> <outdir> [desktop|phone]
const [, , lib] = process.argv, pp = require(lib), fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), G = path.join(__dirname, "..", "geoguessr"), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0; const ok = (v, t) => { n++; if (!v) fails++; console.log(`${v ? "ok  " : "FAIL"} ${t}`); }, same = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + (JSON.stringify(a) === JSON.stringify(b) ? "" : `: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`));
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css", svg: "image/svg+xml", json: "application/json", xml: "application/xml", txt: "text/plain", webp: "image/webp", jpg: "image/jpeg", woff2: "font/woff2" };
const BOT = { // as Google says them, with a Chrome of today
  desktop: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/140.0.0.0 Safari/537.36",
  phone: "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" }, SIZE = { desktop: { width: 1280, height: 900 }, phone: { width: 412, height: 732, isMobile: true, hasTouch: true } };
const text = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&#39;/g, "'").replace(/&amp;/g, "&"), tags = (h, re) => [...h.matchAll(re)].map(m => text(m[1]));
const catalog = f => { const window = {}; new Function("window", fs.readFileSync(f, "utf8"))(window); return window.LEARN_CATALOG; };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-")), asked = [], server = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); let f = path.join(dir, p); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!f.startsWith(dir) || !fs.existsSync(f)) { asked.push(p); r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", TYPES[f.split(".").pop()] || "application/octet-stream"); r.end(fs.readFileSync(f)); });
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const AT = `http://127.0.0.1:${server.address().port}/`, files = Object.fromEntries(Object.entries(require("../geoguessr/learn/tools/translate.js").build("de").out).map(([f, t]) => ["de/" + f, t]));
  require("../tools/move/new-site.js").build(dir, { at: AT, old: "http://127.0.0.1:9/random/geoguessr/", files, env: { OWNER_NAME: "Test Name", OWNER_STREET: "Street 1", OWNER_CITY: "12345 City", OWNER_EMAIL: "a@b.test" } });
  const read = f => fs.readFileSync(path.join(dir, f || "index.html"), "utf8"), of = u => { const f = u.slice(AT.length); return !f || f.endsWith("/") ? f + "index.html" : f; }, C = { en: catalog(path.join(dir, "learn", "catalog.js")), de: catalog(path.join(dir, "de", "learn", "catalog.js")) };

  /* ---- before any script ---- */
  const list = tags(read("sitemap.xml"), /<loc>([^<]*)<\/loc>/g), titles = {}, canon = h => tags(h, /<link rel="canonical" href="([^"]*)"/g), shut = h => /<meta name="robots" content="[^"]*noindex/.test(h); ok(list.length > 100 && new Set(list).size === list.length, `${list.length} addresses in the sitemap, each once`);
  for (const l of ["en", "de"]) { const miss = C[l].maps.filter(m => !list.includes(AT + (l === "en" ? "" : l + "/") + m.page)); same(miss.map(m => m.page), [], `${l}: every quiz of the catalog is in the sitemap`); }
  const bad = { canonical: [], noindex: [], data: [], title: [] }; for (const u of list) {
    const h = read(of(u)), t = tags(h, /<title>([^<]*)<\/title>/g); titles[u] = t[0]; if (JSON.stringify(canon(h)) !== JSON.stringify([u])) bad.canonical.push(u); if (shut(h)) bad.noindex.push(u); if (t.length !== 1 || !t[0]) bad.title.push(u);
    const quiz = C.en.maps.some(m => u.endsWith("/" + m.page)), d = tags(h.replace(/&/g, "&amp;"), /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g); try { const o = d.map(JSON.parse); if (o.some(x => x["@context"] !== "https://schema.org") || (quiz || /\/$/.test(u)) && !o.length || quiz && o[0]["@graph"][0].url !== u) throw 0; } catch { bad.data.push(u); }
  }
  for (const [k, t] of Object.entries({ canonical: "one canonical address, the page itself", noindex: "none is closed to search engines", title: "one title", data: "the data for search engines can be read and are about this page" })) same(bad[k], [], `sitemap: ${t}`);
  const twice = Object.entries(titles).filter(([u, t], i, a) => a.some(([v, w], j) => j !== i && w === t)).map(([u]) => u.slice(AT.length)); same(twice, [], "no title is there twice");
  for (const [l, f] of [["en", "index.html"], ["de", "de/index.html"]]) { const h = read(f), nav = /<div id="sections"><nav hidden>([\s\S]*?)<\/nav>/.exec(h)?.[1] || ""; same(C[l].maps.map(m => m.page).filter(p => !nav.includes(`<a href="${p}">`)), [], `${l}: the start page names every quiz without a script`); }
  const pages = ["", "de/"].flatMap(d => fs.readdirSync(path.join(dir, d)).filter(f => f.endsWith(".html")).map(f => d + f)), views = pages.filter(f => / data-page="[^"]+" data-view=/.test(read(f))), short = ["daily.html", "party.html", "de/daily.html", "de/party.html"];
  same([...views, ...short].filter(f => { const h = read(f), c = canon(h); return c.length !== 1 || !list.includes(c[0]) || c[0] === AT + f || list.includes(AT + f) || views.includes(f) && shut(h); }), [], `${views.length} views and the short addresses lead to an address of the sitemap, and no view is closed`);

  /* ---- with a browser ---- */
  const b = await pp.launch(require("./browser.js"));
  async function open(url, { ua, size = SIZE.desktop, lang = "en-US", store } = {}) {
    const c = await b.createBrowserContext(), p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); p.done = () => c.close(); await p.setViewport(size); await p.evaluateOnNewDocument(() => { window.SYNC_API = "http://127.0.0.1:9"; });
    const s = await p.createCDPSession(), own = (await b.userAgent()).replace("Headless", ""); await s.send("Emulation.setUserAgentOverride", { userAgent: ua || own, acceptLanguage: lang }); if (store) await p.evaluateOnNewDocument(o => { for (const k in o) localStorage.setItem(k, o[k]); }, store); await p.goto(url, { waitUntil: "domcontentloaded" }).catch(e => { if (!/ERR_ABORTED|detached/i.test(e.message)) throw e; }); return p;
  }
  const state = p => p.evaluate(() => ({ url: location.href, title: document.title, lang: document.documentElement.lang, canonical: [...document.querySelectorAll("link[rel=canonical]")].map(l => l.href), shut: !!document.querySelector('meta[name=robots][content*="noindex"]'), shapes: document.querySelectorAll("#view path").length, map: !!document.querySelector("#map"), text: document.body.innerText.trim().length, broken: !!document.querySelector("#broken"), links: [...document.querySelectorAll("a[href]")].map(a => a.href.split(/[?#]/)[0]) }));
  const jobs = [];
  for (const kind of ["desktop", "phone"].filter(k => !process.argv[5] || k === process.argv[5])) for (const u of list) jobs.push(async () => { // at least 3 seconds, as a search engine waits
    const p = await open(u, { ua: BOT[kind], size: SIZE[kind] }), name = `${kind} ${u.slice(AT.length) || "start"}`; await sleep(3000); const s = await state(p), l = u.startsWith(AT + "de/") ? "de" : "en";
    const wrong = [s.url !== u && "the address is " + s.url, s.title !== titles[u] && `the title is "${s.title}", not "${titles[u]}"`, s.lang !== l && "the language is " + s.lang, (s.canonical.length !== 1 || s.canonical[0] !== u) && "canonical: " + s.canonical, s.shut && "noindex", s.map && s.shapes < 5 && `${s.shapes} shapes on the map`, s.text < 100 && `only ${s.text} letters`, s.broken && "it did not load completely", p.errs.length && "errors: " + p.errs.slice(0, 2)].filter(Boolean);
    if (u === AT || u === AT + "de/") { const miss = C[l].maps.filter(m => !s.links.includes(u + m.page)).map(m => m.page); if (miss.length) wrong.push("no link to " + miss); }
    ok(!wrong.length, `${name}${wrong.length ? ": " + wrong.join("; ") : ""}`); await p.done(); });

  /* ---- people: as before ---- */
  const until = async (p, f, ...a) => { const r = await p.waitForFunction(f, { timeout: 12000, polling: 100 }, ...a).then(() => true, () => false); await sleep(700); return r; };
  const person = (what, url, o, end, check) => jobs.push(async () => { const p = await open(AT + url, o); await until(p, e => location.href.split(/[?#]/)[0] === e && document.readyState === "complete", AT + end); const s = await state(p); ok(s.url.split(/[?#]/)[0] === AT + end && !p.errs.length && (!check || check(s)), `person, ${what}: ${s.url.slice(AT.length)} "${s.title}" ${p.errs.slice(0, 2)}`); await p.done(); });
  person("English browser on a German page", "de/privacy.html", {}, "privacy.html", s => s.lang === "en"); person("German browser on an English page", "sources.html", { lang: "de-DE" }, "de/sources.html", s => s.lang === "de"); person("German browser on the start page", "", { lang: "de-DE" }, "de/", s => s.lang === "de");
  person("German was chosen", "de/privacy.html", { store: { "learn.lang": "de" } }, "de/privacy.html", s => s.lang === "de"); person("English was chosen", "sources.html", { lang: "de-DE", store: { "learn.lang": "en" } }, "sources.html", s => s.lang === "en");
  for (const [l, d, lang] of [["en", "", "en-US"], ["de", "de/", "de-DE"]]) for (const [page, mode] of [["learnable-world.html", "capital"], ["learnable-phone-codes-argentina.html", "3"], ["learnable-states-usa.html", ""], ["learnable-world.html", ""]]) { // a quiz gets the short address and the title of its view
    const first = C.en.maps.find(m => m.page === page).modes[0].id, v = views.find(f => (d ? f.startsWith(d) : !f.includes("/")) && read(f).includes(` data-page="${page}" data-view="${mode || first}">`));
    ok(!!v, `${l}: there is a view for ${page} ${mode}`); if (v) person(`${l} ${page} ${mode}`, d + page + (mode ? `?mode=${mode}` : ""), { lang }, v, s => s.title === text(/<title>([^<]*)/.exec(read(v))[1])); }
  let i = 0; await Promise.all(Array.from({ length: 14 }, async () => { while (i < jobs.length) await jobs[i++]().catch(e => ok(false, "stopped: " + (e.stack || e).toString().slice(0, 300))); }));
  same([...new Set(asked)].filter(p => p !== "/favicon.ico"), [], "nothing that is asked for is missing");
  await b.close(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log(fails ? `${fails} of ${n} FAILED` : "ALL PASSED"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
