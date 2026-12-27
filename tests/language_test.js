// One language on every page: opens the German pages and clicks on everything there is, in as many states as possible. What is read and what is English: language.js, it is in every other suite too.
// The store is played here (no wrangler), so that it can give every answer, also every error.
// node language_test.js <puppeteer> <base url> <outdir> [parts: source,pages_1,pages_2,start,friends,device,errors,round_1,round_2,duel,lobby,party,daily,rest]     ONLY=<text in the name of a page> CLICKS=1 prints what was clicked
const pp = require(process.argv[2]), from = process.argv[3], fs = require("fs"), path = require("path"), G = path.join(__dirname, "../geoguessr"), z = ms => new Promise(r => setTimeout(r, ms)), want = (process.argv[5] || "source,pages_1,pages_2,start,friends,device,errors,round_1,round_2,duel,lobby,party,daily,rest").split(",");
let bad = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) bad++; };

/* runs in every page before its scripts: the store, the connection, and a hand that clicks */
function stage({ data, answer: says }) {
  window.SYNC_API = "http://store.test"; window.STAGE = { answer: says, sockets: [], clicked: [], room: null, lobby: null };
  if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in data) localStorage.setItem(k, typeof data[k] === "string" ? data[k] : JSON.stringify(data[k])); }
  const now = Date.now(), week = () => window.HIST ? HIST.weekOf() : 0, card = (n, p, o) => ({ n, f: "fox", p, s: 3, l: [2, 1, 0, 0], c: "DE9FR3", w: [week(), p], ...o }), q = { page: "learnable-states-usa.html", query: "?mode=state", title: "USA states", what: ["All states"], n: 50, check: "a", lang: "en" };
  STAGE.friends = () => ({ t: "all", honor: "", off: { 100009: "Ida" }, sent: { 100002: { id: "s2", code: "481905", at: now, s: "sent" }, 100003: { id: "s3", code: "481905", at: now, s: "later" }, 100004: { id: "s4", code: "481905", at: now, s: "no" }, 100005: { id: "s5", code: "481905", at: now, s: "yes" } }, chat: { n: { 100002: 1, 100003: 4 }, m: ["100004"] },
    inbox: [{ id: "v1", no: "100002", t: "vs", at: now, right: 40, ms: 90000, q }, { id: "v2", no: "100003", t: "vs", at: now, right: 1, ms: 9000, q }, { id: "d1", no: "100004", t: "duel", at: now, code: "481905", q }],
    pals: [["100002", "ok", card("Bo", 1), ["home"]], ["100003", "ok", card("Cleo", 250), ["quiz", "learnable-states-usa.html"]], ["100004", "ok", card("Elif", 0), ["lobby"]], ["100005", "ok", card("Finn", 12), ["watch"]], ["100006", "ok", card("", 5), ["tab"]], ["100007", "ok", card("Gil", 9), null], ["100008", "in", { n: "Hal", f: "cat" }], ["100010", "out", {}], ["100011", "ok", card("Jo", 3), ["learn", "learnable-world.html"]], ["100012", "ok", card("Kai", 3), ["play", "learnable-world.html"]]].map(([no, s, c, on]) => ({ no, s, at: now, card: c, ...(on ? { on } : {}) })) });
  const mail = [{ i: "a00000000001", v: "🙂", at: now - 9e7 }, { i: "a00000000002", v: "👍", at: now - 6e4, o: 1 }], json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
  const store = (u, o) => { // the answer to one question, as sync/worker.js gives it
    const a = STAGE.answer, b = JSON.parse(o?.body || "{}"), p = u.replace("http://store.test", ""); if (a === "net") throw new TypeError("Failed to fetch"); if (a && a !== "good") return json({ error: a, asks: true }, 409);
    if (p === "/u") return json({ id: "100001" }); if (p === "/d") { STAGE.quiz = b.quiz || b; return json({ code: "481905" }); } if (/^\/d\//.test(p)) return json({ quiz: q }); if (/\/link$/.test(p)) return json({ card: { n: "Ada", f: "fox" } }); if (/answer\?/.test(p)) return json(STAGE.no ? { no: 1 } : { wait: 1 }); if (!/^\/u\//.test(p)) return json({ code: "481905", id: "q1", until: Date.now() + 6e5, state: STAGE.asked ? "asked" : "open", ask: STAGE.asked });
    if (b.t === "talk") return json({ l: b.no === "100007" ? [] : mail }); if (b.t === "write") return json({ m: { i: b.i, v: b.v, at: Date.now(), o: 1 } }); if (b.t === "link") return json({ link: { k: "a".repeat(24), until: now + 6e8 } }); if (b.t === "bests") return json({ b: {} }); if (b.t === "add") return json({ ...STAGE.friends(), s: b.no === "100002" ? "ok" : "out" }); return json(STAGE.friends());
  };
  const F = window.fetch; window.fetch = async (u, o) => String(u?.url || u).startsWith("http://store.test") ? store(String(u?.url || u), o) : F(u, o);
  window.WebSocket = class { constructor(u) { this.url = u; this.readyState = 1; STAGE.sockets.push(this); setTimeout(() => { if (STAGE.answer !== "good") { this.readyState = 3; this.onclose?.({ code: 1006 }); return; } this.onopen?.(); if (/\/u\//.test(u)) this.onmessage?.({ data: JSON.stringify(STAGE.friends()) }); else STAGE.lobby?.(this); }, 10); } send() {} close() { this.readyState = 3; } addEventListener() {} };
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.copied = t; learnSays(JSON.stringify([document.documentElement.lang, t, "copied", location.href])); }, write: async () => {} } });
  /* the next thing that was not clicked yet: in the front window, else on the page. At most a few of the same kind */
  const did = new Map(JSON.parse(sessionStorage.did || "[]")), seen = new WeakSet(); 
  STAGE.step = (most = 6) => {
    const wins = [...document.querySelectorAll("dialog[open]")], root = wins.at(-1) || document.body, l = root.querySelectorAll("button,summary,a[href],label,[role=button],[role=tab],[role=switch],[data-ref],input[type=checkbox],input[type=radio],select,input[type=text],input[type=search],input:not([type])");
    for (const e of l) {
      if (seen.has(e) || !e.checkVisibility() || e.disabled || e.closest("#langs,#lang,[data-nav=lang],[hreflang],.x[data-d=close],[data-f=close],[data-c=close],#pclose")) continue; const kind = `${wins.length ? wins.at(-1).id || wins.at(-1).className : ""}|${e.tagName}|${e.id}|${(e.getAttribute("class") || "").split(" ")[0]}|${Object.keys(e.dataset)}|${e.id ? "" : e.parentElement?.id || e.parentElement?.className?.baseVal || e.parentElement?.className}`, n = did.get(kind) || 0, few = e.closest("#map,#chips,.chips,#codes,.jmap,[data-ref]") || e.matches("[data-ref]") || e.tagName === "A";
      if (n >= (few ? 2 : most)) continue; did.set(kind, n + 1); sessionStorage.did = JSON.stringify([...did]); seen.add(e); STAGE.clicked.push(`${kind} ${(e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 30).replace(/\s+/g, " ")}`);
      if (e.matches("select")) { for (const o of [...e.options].slice(0, 4)) { e.value = o.value; e.dispatchEvent(new Event("change", { bubbles: true })); } return 1; }
      if (e.matches("input:not([type=checkbox]):not([type=radio])")) { const was = e.value; for (const v of ["qqqq", "a", "123456", was]) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } return 1; }
      try { e.focus?.({ preventScroll: true }); e.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); e.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); if (e.click) e.click(); else e.dispatchEvent(new MouseEvent("click", { bubbles: true })); } catch {} return 1;
    }
    if (wins.length) { wins.at(-1).close(); wins.at(-1).dispatchEvent(new Event("cancel")); return 1; } return 0;
  };
  /* a round to its end: every wrong-th question wrong, and once a hint, a skipped question */
  STAGE.play = async (wrong, all) => {
    const w = ms => new Promise(r => setTimeout(r, ms)), keys = () => typeof KS !== "undefined" ? KS : Object.keys(REG[mode]), right = () => Q.type === "two" ? sideOf(Q.key) : Array.isArray(Q.right) && !Q.right.includes(Q.key) ? Q.right[0] : Q.key;
    document.querySelectorAll("dialog[open]").forEach(d => d.close()); if (!live()) { if (all) fillSets("all"); begin(); } await w(60);
    for (let i = 0; i < 900 && live(); i++) { if (wrong && i === 1) { hint(); await w(20); hint(); await w(20); } if (wrong && i === 3) { answer(null); await w(20); } else if (wrong && i % wrong === 1) { answer(keys().find(k => k !== Q.key)); await w(i < 9 ? 20 : 0); } if (live()) answer(right()); if (live() && Q.reveal) { clearTimeout(wait); ask(); } } await w(900); return live() ? "it does not end" : "done";
  };
  addEventListener("click", e => { const a = e.target.closest?.("a[href]"); if (a && !/^#/.test(a.getAttribute("href"))) e.preventDefault(); }); // it stays on this page
}

(async () => {
  const base = await require("./serve.js")(from), br = await pp.launch(require("./browser.js")), DAY = 864e5, day = n => new Date(Date.now() - n * DAY).toISOString().slice(0, 10), only = process.env.ONLY;
  const USER = { "learn.lang": "de", "learn.user": ["100001", "x".repeat(32)], "learn.name": "Ada", "learn.avatar": "fox", "learn.tip": "1" };
  const open = async (url, { w = 1366, data = USER, answer = "good" } = {}) => {
    const c = await br.createBrowserContext(), p = await c.newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); p.on("dialog", d => d.accept().catch(() => {})); await p.setViewport({ width: w, height: w < 500 ? 844 : 800, isMobile: w < 500, hasTouch: w < 500 }); await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    const s = await p.createCDPSession(), go = p.goto; let free = false; await s.send("Fetch.enable", { patterns: [{ resourceType: "Document" }] }); s.on("Fetch.requestPaused", e => s.send(...free ? ["Fetch.continueRequest", { requestId: e.requestId }] : ["Fetch.failRequest", { requestId: e.requestId, errorReason: "Aborted" }]).catch(() => {})); // nobody leaves the page by a click
    p.goto = async (...a) => { free = true; try { return await go.apply(p, a); } finally { free = false; } }; p.reload = () => p.goto(p.url());
    await p.evaluateOnNewDocument(stage, { data, answer }); await p.goto(base + "de/" + url); await z(250); p.own = p.url().split(/[?#]/)[0]; p.end = () => c.close(); return p;
  };
  /* click until nothing new is left. A script may lead to another page: back again */
  const crawl = async (p, n, { max = 150, least = 5, most, again } = {}) => {
    const all = []; let steps = 0, home = 0; for (; steps < max; steps++) {
      let r = 0; try { r = await p.evaluate(m => STAGE.step(m), most); await z(25); if (p.url().split(/[?#]/)[0] !== p.own) throw Error("away"); } catch { if (++home > 12) break; await z(200); await p.goto(p.isClosed() ? "" : p.own).catch(() => {}); await z(250); if (again) await again(p).catch(() => {}); continue; } if (!r) break;
    }
    const l = await p.evaluate(() => STAGE.clicked).catch(() => []); all.push(...l); ok(steps >= least, `${n}: ${steps} clicks${home ? `, ${home} times back` : ""}${steps >= max ? ", not everything" : ""}`); if (process.env.CLICKS) console.log(all.map(s => "       " + s).join("\n"));
  };
  const progress = p => p.evaluate(() => { const day = 864e5, now = Date.now(), put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), sets = {}; CAT.maps.slice(0, 9).forEach((m, i) => { const q = m.modes[0]; put(m.store + ".levels", Object.fromEntries(keysOf(m, q.id).slice(0, 40).map(k => [m.quiz ? q.id + "/" + k : k, 3]))); sets[`${m.id || m.store}|${q.id}.all`] = { store: m.store, mode: q.id, set: "all", c: 3, np: i % 3 ? 1 : 0, lv: 1 + i % 4, keep: 0, best: 12, p: now - (3 + i * 5) * day, at: now - i * day, due: i % 2, l: "Alle", n: 12, ms: 60000 }; });
    put("learn.sets", sets); put("learn.marks", { "round:1": 0, "days:7": now, "areas:100": now - day, "perfect:1": now, ["quiz:" + CAT.maps[0].store + ":" + CAT.maps[0].modes[0].id]: now }); put("learn.log", Object.fromEntries([0, 1, 2, 5].map(i => [new Date(now - i * day).toISOString().slice(0, 10), 60]))); });

  /* ---- what no browser can see ---- */
  const source = async () => {
    const T = fs.readdirSync(__dirname).filter(f => /_test\.js$/.test(f)), free = T.filter(f => { const s = fs.readFileSync(path.join(__dirname, f), "utf8"); return /\.launch\(/.test(s) && (!s.includes('require("./browser.js")') || /executable[P]ath:/.test(s)); }); ok(!free.length, "every suite starts the browser with browser.js, so every page is read " + free);
    const css = [...fs.readdirSync(G).filter(f => /\.(css|html)$/.test(f)), ...fs.readdirSync(path.join(G, "learn")).filter(f => /\.(css|js)$/.test(f)).map(f => "learn/" + f)], words = [], from = new Set(); for (const f of css) for (const m of fs.readFileSync(path.join(G, f), "utf8").matchAll(/[;{ ]content: ?("(?:[^"\\]|\\.)*"|attr\([\w-]+\))/g)) if (/^attr/.test(m[1])) from.add(m[1].slice(5, -1)); else if (/[a-z]{2}/i.test(m[1].replace(/\\[0-9a-f]+/gi, "")) && m[1] !== '"VS"') words.push(f + ": " + m[1]);
    ok(!words.length, "no words in the styles, nobody could translate them " + words.slice(0, 5)); const read = /ATTR = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(__dirname, "language.js"), "utf8"))[1]; ok([...from].every(a => read.includes(`"${a}"`)), "what the styles take from attributes is read: " + [...from]);
    ok(["de/learn", "de/go"].every(d => !fs.existsSync(path.join(G, d)) || fs.readdirSync(path.join(G, d)).length), "the German pages are there");
  };
  /* ---- every German page, everything on it folded out ---- */
  const pages = async part => {
    const all = fs.readdirSync(path.join(G, "de")).filter(f => /\.html$/.test(f)).filter(f => !only || f.includes(only)), l = all.filter((_, i) => i % 2 === part - 1); let i = 0, n = 0; const c = await br.createBrowserContext();
    await Promise.all([1, 2, 3].map(async () => { const p = await c.newPage(); await p.setViewport({ width: 1366, height: 800 }); await p.evaluateOnNewDocument(() => { localStorage.setItem("learn.lang", "de"); }); while (i < l.length) { const f = l[i++]; await p.goto(base + "de/" + f, { waitUntil: "load" }).catch(() => {}); await z(40); await p.evaluate(() => document.querySelectorAll("details").forEach(d => { d.open = true; })).catch(() => {}); if (/\/de\//.test(p.url())) n++; else ok(false, `${f} leads to ${p.url()}`); } }));
    ok(n === l.length && n > 0, `${n} of ${all.length} German pages`); await c.close();
  };

  const jobs = {
    source, pages_1: () => pages(1), pages_2: () => pages(2),
    async start() { // the start page: new, with progress, on a phone. Everything on it: menu, profile, settings, sound, version notes
      let p = await open("learnable-overview.html", { data: { "learn.lang": "de" } }); await crawl(p, "start page, new", { max: 160 }); await p.end();
      p = await open("learnable-overview.html", { w: 390 }); await progress(p); await p.reload(); await z(300); await crawl(p, "start page, progress", { max: 330 }); await p.end();
    },
    async friends() { // everybody is there, in every place
      for (const w of [1366, 390]) { const p = await open("learnable-overview.html", { w }), prof = async p => { await p.evaluate(() => Profile.open()); await z(200); }; await prof(p); ok(await p.evaluate(() => Friends.pals.length) === 10, "ten friends and requests"); await p.evaluate(() => document.querySelector("#profile [data-f=all]")?.click()); await crawl(p, "friends " + w, { max: 220, most: 12, again: prof }); await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); Friends.write("100002"); }); await z(500); await p.evaluate(() => document.querySelector(".fctop [data-c=menu]")?.click()); await crawl(p, "messages " + w, { max: 60 }); await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); Profile.open(); }); await z(100); await p.evaluate(() => document.querySelector("#profile [data-f=add]").click()); await z(150);
        for (const [no, said] of [["123456789", "Anfrage"], ["100002", "Freunde"]]) { await p.evaluate(no => { const i = document.querySelector("#fno"); i.value = no; i.form.requestSubmit(); }, no); await z(150); const t = await p.evaluate(() => document.querySelector(".fsay")?.textContent || ""); ok(t.includes(said), `asked ${no}: ${t}`); } await p.end(); }
      const p = await open("learnable-states-germany.html"); await z(300); await crawl(p, "a map with friends", { max: 90 }); await p.end();
    },
    async device() { // two devices: a code, somebody wants to connect, the code of the other one, yes and no, every error
      const show = (p, v) => p.evaluate(v => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); Connect.show(v); }, v), text = p => p.evaluate(() => document.querySelector("#connect")?.innerText.replace(/\s+/g, " ").slice(0, 70) || ""), hit = (p, b) => p.evaluate(b => document.querySelector(`#connect [data-b=${b}]`)?.click(), b);
      const type = p => p.evaluate(() => { const i = document.querySelector("#cin"); if (!i) return; i.value = "481905"; i.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("#cform").requestSubmit(); }), seen = new Set();
      const p = await open("learnable-overview.html"); await show(p, "show"); await z(500); seen.add(await text(p)); await crawl(p, "a code for another device", { max: 20 });
      for (const name of ["iphone|safari", "ipad|safari", "phone|chrome", "tablet|samsung", "win|edge", "mac|firefox", "chromebook|chrome", "linux|firefox", "other|other", ""]) { await p.evaluate(n => { STAGE.asked = { name: n, pub: "x" }; }, name); await show(p, "show"); await z(name === "iphone|safari" ? 2600 : 150); await show(p, "ask"); await z(30); } seen.add(await text(p)); await hit(p, "no"); await z(150); seen.add(await text(p)); await show(p, "ask"); await hit(p, "yes"); await z(200); seen.add(await text(p));
      await p.evaluate(() => { STAGE.asked = undefined; const now = Date.now(), k = "k".repeat(43); localStorage.setItem("learn.sync", JSON.stringify({ id: "a", k, at: now, kept: 1 })); }); for (const v of ["list", "again", "wait", "asking", "confirm", "show"]) { await show(p, v).catch(() => {}); await z(60); seen.add(await text(p)); } await crawl(p, "connected", { max: 20, least: 1 }); await p.end();
      for (const e of ["good", "no", "gone", "busy", "wait", "full", "denied", "net"]) { const q = await open("learnable-overview.html", { data: { "learn.lang": "de" } }); await show(q, "show"); await z(200); await q.evaluate(e => { if (e === "no") STAGE.no = 1; else STAGE.answer = e; }, e); await type(q); await z(e === "no" ? 2600 : 300); seen.add(await text(q)); await q.end(); }
      for (const h of ["#join=481905." + "a".repeat(22), "#key=" + "a".repeat(43)]) { const q = await open("learnable-overview.html" + h); await z(200); seen.add(await text(q)); await hit(q, "join"); await z(500); seen.add(await text(q)); await q.end(); }
      ok(seen.size >= 9, `${seen.size} windows about devices: ${[...seen].map(t => t.slice(0, 24)).join(" | ")}`);
    },
    async errors() { // the store says no, in every way it can. And nobody answers
      for (const e of ["gone", "self", "full", "wait", "many", "day", "off", "shut", "bad", "denied", "busy", "locked", "kicked", "net"]) {
        const p = await open("learnable-overview.html"); await p.evaluate(() => Profile.open()); await z(150); await p.evaluate(() => { document.querySelector("#profile [data-f=add]")?.click(); }); await z(150); await p.evaluate(e => { STAGE.answer = e; }, e);
        for (const no of ["123456789", "12"]) { await p.evaluate(no => { const i = document.querySelector("#fno"); if (i) { i.value = no; i.form.requestSubmit(); } }, no); await z(60); } await p.waitForFunction(() => document.querySelector(".fsay")?.textContent.length > 5, { timeout: 9000, polling: 50 }).catch(() => {}); const said = await p.evaluate(() => document.querySelector(".fsay")?.textContent || ""); ok(said.length > 5, `${e}: ${said}`);
        await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); Friends.write("100003"); }); await z(350); await p.evaluate(() => { const i = document.querySelector(".fcfield input"); if (i) { i.value = "🙂"; i.form.requestSubmit(); } }); await z(120); await p.evaluate(() => { document.querySelector(".fchat [data-c=close]")?.click(); Profile.open(); }); await z(80);
        for (const f of ["yes", "no", "play", "away", "later", "join", "nope", "free", "block", "erase"]) { await p.evaluate(f => document.querySelector(`[data-f=${f}]`)?.click(), f); await z(25); } await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.querySelector("[data-nav=device],#device,[data-connect]")?.click(); window.Connect?.show?.(); }); await z(120); await crawl(p, e + ", connect a device", { max: 14, least: 1 }); await p.end();
        const g = await open("learnable-party.html", { answer: e }); await g.evaluate(() => { document.querySelector("#pthost")?.click(); }); await z(120); await g.evaluate(() => { const i = document.querySelector("#ptcode"); if (i) { i.value = "481905"; i.dispatchEvent(new Event("input", { bubbles: true })); i.form?.requestSubmit(); } }); await z(200); await crawl(g, e + ", party", { max: 6, least: 1 }); await g.end();
        const l = await open("learnable-overview.html#friend=100002." + "a".repeat(24), { answer: e }); await z(200); await l.end();
      }
      const l = await open("learnable-overview.html#friend=100002." + "a".repeat(24)); await z(300); await crawl(l, "the link of a friend", { max: 8, least: 1 }); await l.end();
    },
    round_1: () => rounds(["states-germany", "phone-codes-argentina", "writing-world", "road-lines-world"]), round_2: () => rounds(["world", "highways-usa", "cities-world"]),
    async duel() { // a challenge: made, opened by somebody else, won and lost
      const p = await open("learnable-states-germany.html"), all = right => p => p.evaluate(n => STAGE.play(n, true), right ? 0 : 3);
      await all(false)(p); await p.evaluate(() => document.querySelector("#dare").click()); await z(200); await p.evaluate(() => document.querySelector("#duel [data-d=copy],dialog[open] [data-d=copy]").click()); await z(100); const link = await p.evaluate(() => (/https?:\S+/.exec(window.copied || "") || [""])[0]); ok(/#/.test(link), "the link of a challenge " + link.slice(0, 80)); await crawl(p, "a challenge", { max: 40 }); await p.end();
      for (const right of [true, false]) { const q = await open("learnable-states-germany.html" + link.slice(link.indexOf("#"))); await z(300); ok(await q.evaluate(() => !!document.querySelector("dialog[open]")), "somebody opens it"); await q.evaluate(() => document.querySelector("dialog[open] .main")?.click()); await z(200); await all(right)(q); await crawl(q, `the end of a duel, ${right ? "won" : "with mistakes"}`, { max: 40 }); await q.end(); }
    },
    async lobby() { await rooms("learnable-states-germany.html"); }, async party() { await rooms("learnable-party.html"); },
    async daily() { // before, after, another day, on a phone
      for (const w of [1366, 390]) { const p = await open("learnable-daily.html", { w }).catch(() => null) || await open("daily.html", { w }); await crawl(p, "quiz of the day " + w, { max: 60, least: 3 }); await p.goto(p.own); await z(300); for (let i = 0; i < 40; i++) { const r = await p.evaluate(i => { const l = [...document.querySelectorAll("main button")].filter(e => e.checkVisibility() && !e.disabled), b = l.find(e => /main/.test(e.className)) || l[i % Math.max(1, l.length)]; b?.click(); return l.length; }, i).catch(() => 0); await z(60); if (!r) break; } await crawl(p, "quiz of the day, played " + w, { max: 60, least: 3 }); await p.end(); }
    },
    async rest() { // the pages without a map, notes of the versions, the move to another address, without a connection
      for (const f of ["learnable-party.html", "patch-notes.html", "imprint.html", "privacy.html", "sources.html", "move.html", "index.html"]) { if (!fs.existsSync(path.join(G, "de", f))) continue; const p = await open(f); await crawl(p, f, { max: 40, least: 1 }); await p.end(); }
      const p = await open("learnable-overview.html"); await p.setOfflineMode(true); await p.evaluate(() => { STAGE.answer = "net"; dispatchEvent(new Event("offline")); }); await z(200); await crawl(p, "offline", { max: 80 }); await p.setOfflineMode(false); await p.evaluate(() => dispatchEvent(new Event("online"))); await z(100); await p.end();
      const n = await open("learnable-overview.html"); await n.evaluate(() => { SITE.next ||= "https://example.org/"; const s = document.createElement("script"); s.src = document.querySelector("script[src*='history.js']").src.replace(/history\.js.*/, "notice.js"); document.head.append(s); }); await z(200); ok(await n.evaluate(() => !!document.querySelector("#moving")), "the notice about the new address"); await n.end();
    },
  };
  /* the chooser, a round with right, wrong, hint, show and skip, the result and everything in it, the lesson */
  async function rounds(maps) {
      for (const f of maps.filter(f => !only || f.includes(only))) {
        const p = await open(`learnable-${f}.html`, { w: f === "world" ? 390 : 1366 }); await crawl(p, f, { max: 70 }); await p.goto(p.own); await z(200); await p.evaluate(() => picker.open()); await crawl(p, f + ", choose a quiz", { max: 60, again: p => p.evaluate(() => picker.open()) }); await p.goto(p.own); await z(200);
        const play = wrong => p.evaluate(wrong => STAGE.play(wrong), wrong).catch(e => e.message);
        const one = await play(4); ok(one === "done", `${f}: a round to the end ${one}`); await crawl(p, f + ", result", { max: 60 }); await p.goto(p.own); await z(200); ok(await play(0) === "done", f + ": a perfect round"); await z(300); await p.evaluate(() => document.querySelector("#share,[data-share]")?.click()); await z(200); await crawl(p, f + ", perfect", { max: 25, least: 1 });
        await p.goto(p.own); await z(200); if (await p.$("#learn")) { await p.evaluate(() => document.querySelector("#learn").click()); await z(150); await crawl(p, f + ", lesson", { max: 60 }); } await p.end();
      }
    }
  /* the lobby of a live duel and the party: every way to play, as host, guest and somebody who watches, before, during and after */
  async function rooms(f) {
    const p = await open(f, { data: { ...USER, "learn.name": "" } }), say = async (o, n = 4) => { await p.evaluate(o => STAGE.sockets.filter(s => /\/d\//.test(s.url)).at(-1)?.onmessage?.({ data: JSON.stringify({ ...STAGE.room, ...o }) }), o); await z(40); await see(`${o.mode} ${o.phase}${o.watch ? " watched" : ""}`); for (let i = 0; i < n; i++) { await p.evaluate(() => STAGE.step(3)).catch(() => {}); await z(15); if (p.url().split(/[?#]/)[0] !== p.own) return false; } return true; };
    let shown = 0, dark = []; const see = async n => { const t = await p.evaluate(() => (document.querySelector("#duel") || document.querySelector("#panel,main"))?.innerText || "").catch(() => ""); if (t.length > 40) shown++; else dark.push(n); };
    const enter = async () => { // always a new lobby. Without loading the page again if that is possible
      const go = () => p.evaluate(async () => {
        const s = o => ({ no: 1, name: "", ready: false, on: true, out: false, log: [], got: [], ms: 0, wins: 0, side: 0, ...o }), [page, query] = window.Party?.here ? [Party.quiz.page, ""] : Duel.kit.link().split(/(?=\?)/), wait = f => new Promise(r => { let i = 0; const t = setInterval(() => { if (f() || ++i > 60) { clearInterval(t); r(!!f()); } }, 10); }); try { Live.reset(); } catch {} document.querySelectorAll("dialog[open]").forEach(d => d.close());
        STAGE.room = { t: "state", multi: 1, mode: "duel", look: 1, chat: 640, emo: 150, fun: 1, talk: 1, said: null, quiz: { page, query: query || "", title: window.Party?.here ? "Party" : "x", what: [], n: 9, check: "a" }, team: false, phase: "lobby", round: 0, seed: 0, in: 0, lock: false, asks: false, eyes: 0, crowd: [], wait: [], off: [], me: s({ host: true, no: 2 }), you: undefined }; STAGE.lobby = w => { if (STAGE.quiz?.page) STAGE.room.quiz = STAGE.quiz; w.onmessage?.({ data: JSON.stringify(STAGE.room) }); }; Live.host(); return wait(() => Live.state && document.querySelector("#duel"));
      }).catch(() => false);
      if (p.url().split(/[?#]/)[0] !== p.own || !await go()) { await p.goto(p.own); await z(250); await go(); }
    };
    await enter(); ok(await p.evaluate(() => !!Live.state), f + ": a lobby"); 
    const S = o => ({ no: 1, name: "", ready: false, on: true, out: false, log: [], got: [], ms: 0, wins: 0, side: 0, ...o }), done = [[0, 900, "ok"], [1, 900, "no"], [2, 800, "hint"]], six = ["Bo", "Cleo", "", "Elif", "Finn"].map((name, i) => S({ name, no: 10 + i, side: i % 2, ready: i % 2 > 0, on: i !== 3, log: done.slice(0, i % 4), ms: i % 2 ? 9000 : 0, wins: i }));
    for (const mode of ["duel", "team", "all", "sides"]) for (const host of [true, false]) for (const phase of ["lobby", "play", "over"]) {
      const many = /all|sides/.test(mode), me = S({ host, no: 2, name: host ? "Ada" : "", log: phase === "lobby" ? [] : done, ms: phase === "over" ? 8000 : 0, wins: 1 }), you = S({ no: 3, name: "Bo", host: !host, ready: true, log: phase === "lobby" ? [] : done.slice(0, 2), ms: phase === "over" ? 9900 : 0 });
      const sides = many ? { me, you: undefined, seat: 0, seats: [me, ...six], crowd: [{ no: 30, name: "Kai" }, { no: 31, name: "" }] } : { me, you, crowd: [{ no: 30, name: "Kai" }] };
      for (const more of [{}, phase === "play" ? { in: 3000 } : many ? { seats: [{ ...me, side: 1 }, ...six.slice(0, 1).map(s => ({ ...s, ready: true }))], me: { ...me, side: 1, ready: true } } : { me: { ...me, ready: true }, you: { ...you, ready: true, side: 1 } }, { lock: true, asks: true, wait: [{ no: 7, name: "Lou" }, { no: 8, name: "" }], off: [{ no: 9, name: "Max" }] }, { fun: 0, talk: 0, said: { no: 1, v: "new", s: 1, name: "Bo", q: { page: "learnable-world.html", query: "", title: "World", what: ["Flags"], n: 9, check: "a", lang: "en" }, ago: 10 } }, { you: many ? undefined : { ...you, on: false, out: phase !== "lobby" }, eyes: 2 }]) { await enter(); await say({ mode, team: mode === "team", phase, round: phase === "lobby" ? 0 : 1, ...sides, ...more }, 5); }
      await enter(); await say({ mode, team: mode === "team", phase, round: phase === "lobby" ? 0 : 1, watch: true, me: undefined, you: undefined, who: many ? [me, ...six] : [me, you] }, 6);
    }
    /* a duel from the lobby to its end: ready, the countdown, the others get on, done, over. Won, lost and a draw */
    if (!/party/.test(f)) for (const mode of ["duel", "team", "all", "sides"]) for (const [i, pts] of [["ok"], ["no"]].entries()) {
      const many = /all|sides/.test(mode), me = S({ host: !i, no: 2, name: "Ada", side: i }), rest = many ? six.slice(0, 4).map(x => ({ ...x, on: true, ready: false, log: [], ms: 0 })) : [S({ no: 3, name: i ? "" : "Bo", host: !!i })], st = (a, b, o) => ({ mode, team: mode === "team", crowd: [], me: { ...me, ...a }, ...(many ? { seat: 0, seats: [{ ...me, ...a }, ...rest.map(x => ({ ...x, ...b }))] } : { you: { ...rest[0], ...b } }), ...o });
      await enter(); await say(st({}, {}, { phase: "lobby" }), 0); await say(st({}, { ready: true }, { phase: "lobby" }), 0); await say(st({ ready: true }, {}, { phase: "lobby" }), 0); await say(st({}, {}, { phase: "play", round: 1, seed: 5, in: 700 }), 0); await z(900);
      const n = await p.evaluate(() => typeof Q !== "undefined" && Q ? Q.keys.length : 0).catch(() => 0), log = how => Array.from({ length: n }, (_, i) => [i, 900 + i, how]); ok(n > 0, `${mode}: the round begins`); await say(st({}, { log: log(pts[0]).slice(0, 5) }, { phase: "play", round: 1, seed: 5 }), 0); ok(await p.evaluate(() => STAGE.play(3)).catch(e => e.message) === "done", `${mode}: played`);
      await say(st({ log: log("ok"), ms: 9000 }, { log: log(pts[0]).slice(0, 7) }, { phase: "play", round: 1, seed: 5 }), 3); await say(st({ log: log("ok"), ms: 9000, wins: 1 }, { log: log(pts[0]), ms: i ? 8000 : 12000 }, { phase: "over", round: 1, seed: 5 }), 12); await p.evaluate(() => document.querySelector("[data-again=rematch],#rematch")?.click()).catch(() => {}); await z(60);
    }
    for (const v of ["yes", "no", "back"]) { await enter(); await say({ said: { no: 5, v, s: 0, name: "Ada", q: { page: "learnable-world.html", query: "", title: "World", what: [], n: 9, check: "a", lang: "en" }, ago: 5 } }, 1); }
    for (const code of [4000, 4001, 4002, 4003, 4005, 1006]) { await enter(); await p.evaluate(code => { const s = STAGE.sockets.filter(s => /\/d\//.test(s.url)).at(-1); s.readyState = 3; s.onclose?.({ code }); }, code); await z(120); await p.evaluate(() => { try { Live.reset(); } catch {} }); }
    await p.evaluate(() => { try { Live.reset(); } catch {} }).catch(() => {}); await p.goto(p.own); await z(200); await crawl(p, f + ", at the end", { max: 40, least: 2 }); ok(shown > 130 && dark.length < 12, `${f}: ${shown} states of a lobby, nothing to see in ${dark.length}: ${[...new Set(dark)].slice(0, 8)}`); await p.end();
  }
  const list = want.filter(w => jobs[w]); ok(list.length === want.length, "parts: " + want); for (const j of list) { const t = Date.now(); try { await jobs[j](); } catch (e) { ok(false, `${j}: ${e.stack.slice(0, 400)}`); } console.log(`     ${j}: ${Math.round((Date.now() - t) / 1000)} s`); }
  await br.close(); console.log(bad ? bad + " FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
})();
