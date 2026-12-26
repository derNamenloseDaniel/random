// Nothing covers anything: buttons can be hit, texts can be read, floating parts keep apart, areas for a tap are large enough. Rules: "Layout" in geoguessr/learn/QUIZ.md
// node overlap_test.js <puppeteer> <base url> <outdir> <part>[,part] [WxH,WxH] [en,de] [state,state]     parts: see PARTS. "proof": overlaps made on purpose have to be found
const [, , lib, base, out, parts = "proof", sizes = "", langs = "", states = ""] = process.argv, pp = require(lib), path = require("path"), z = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const PHONES = ["320x568", "360x640", "390x844", "430x932"], ALL = [...PHONES, "568x320", "844x390", "768x1024", "1440x900"], FEW = ["320x568", "390x844", "844x390"];

/* what may lie on something else, each with the reason. Everything new belongs into the free places instead */
const MAY = [
  ["#lens", "#tip", "the enlarged area lies on the hint line for a moment, on desktops"],
  ["#alabels button", "#acard", "the maps of a country open like a menu over its neighbors, a click beside it closes it"],
  ["#unfold", "#lens", "the enlarged area is asked for by pointing, the tab is still there afterwards"],
];
const DECO = ".tag"; // the badge on the corner of a picture in the profile. It has a text of its own to point at, the rest of the picture is the link
/* smaller than 44 px (40 between lines of text) on purpose */
const SMALL = [
  [".codes button, #chips button, .c4 [data-ref], .wn", "lists with up to 100 numbers: larger ones would not fit on the screen"],
  [".tdots button", "one bar for each step of a lesson, up to 16 in a row; Back and Next do the same"],
  ["p a, li:not(.rest) p a, p button.link, .slow button, small a, .ref, .credit a, figcaption a, .about a, details p a", "links inside a text"],
];

/* runs in the page. o: {scope: only what is in here, tap: least size of a tap area or 0, may, small} */
const ROWS = "label, .trow, .rel a, .wmore, li a, li button, summary, .card h3 a, #hits a, .plist button"; // rows of a list: 40 px
function audit(o) {
  const bad = new Map(), W = innerWidth, H = innerHeight, say = (k, t) => { if (!bad.has(k)) bad.set(k, t); }, cut = s => s.replace(/\s+/g, " ").trim().slice(0, 26);
  const name = e => { const own = n => n.id ? "#" + n.id : n.tagName.toLowerCase() + [...n.classList].slice(0, 2).map(c => "." + c).join(""), t = cut(e.getAttribute?.("aria-label") || e.innerText || e.title || e.value || ""); return (e.id || !e.parentElement ? own(e) : (e.parentElement.closest("[id]") ? "#" + e.parentElement.closest("[id]").id + " " : "") + own(e)) + (t ? ` "${t}"` : ""); };
  const dialogs = [...document.querySelectorAll("dialog[open]")].filter(e => e.matches(":modal")), root = o.scope ? [...document.querySelectorAll(o.scope)] : dialogs.length ? [dialogs.at(-1)] : [document.body];
  const vis = e => e.checkVisibility({visibilityProperty:true, opacityProperty:true}) && !e.closest("[inert]"), all = s => root.flatMap(r => [...(r.matches(s) ? [r] : []), ...r.querySelectorAll(s)]).filter(vis);
  const lifted = [], st = document.createElement("style"); st.textContent = "#tip,#lens,#bubble,#akey,.emofly,#lktip{pointer-events:auto!important}*{scroll-behavior:auto!important}"; document.head.append(st);
  for (const e of all("*")) if (!e.closest("svg") && getComputedStyle(e).pointerEvents === "none" && !e.matches("#tip,#lens,#bubble,#akey,.vh") && e.innerText?.trim()) { e.style.pointerEvents = "auto"; lifted.push(e); } // texts that a click passes through
  const holds = (e, t) => t && (t.closest(o.deco) || e === t || e.contains(t) || t.closest("label")?.contains(e)), at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : document.elementFromPoint(x, y);
  const scrolled = [...document.querySelectorAll("*")].filter(e => e.scrollTop || e.scrollLeft).map(e => [e, e.scrollTop, e.scrollLeft]), sy = scrollY, back = () => { for (const [e, t, l] of scrolled) { e.scrollTop = t; e.scrollLeft = l; } scrollTo(0, sy); };

  /* 1. nothing is wider than the page */
  if (document.documentElement.scrollWidth > W + 1) { const w = all("*").filter(e => e.getBoundingClientRect().right > W + 1).at(-1); say("wide", `the page is ${document.documentElement.scrollWidth - W} px too wide: ${w ? name(w) : "?"}`); }

  /* 2. every button, link and field can be hit in its middle and near its corners */
  const ctl = all("a[href],button,select,summary,textarea,[role=button],input").map(e => e.tagName === "INPUT" && (/radio|checkbox/.test(e.type)) ? e.closest("label") || e : e).filter((e, i, l) => l.indexOf(e) === i && !e.disabled && !e.closest("svg") && vis(e) && e.getBoundingClientRect().width > 1);
  const probe = e => { const r = [...e.getClientRects()].sort((a, b) => b.width * b.height - a.width * a.height)[0]; if (!r) return ["no place"]; const round = parseFloat(getComputedStyle(e).borderRadius) >= 45, dx = round ? r.width * .25 : Math.min(r.width * .25, 14), dy = round ? r.height * .25 : Math.min(r.height * .25, 10), hit = [];
    for (const [x, y] of [[r.left + r.width / 2, r.top + r.height / 2], [r.left + dx, r.top + dy], [r.right - dx, r.top + dy], [r.left + dx, r.bottom - dy], [r.right - dx, r.bottom - dy]]) { const t = at(x, y); if (!holds(e, t)) hit.push(t ? name(t) : "the edge of the screen"); } return hit; };
  const inside = e => { const r = e.getBoundingClientRect(); return r.top > 24 && r.bottom < H - 24 && r.left > -1 && r.right < W + 1; };
  const reach = (e, r, ok) => { for (const v of [.5, .8, .25]) { scrollBy(0, r().top - H * v); if (ok()) return true; } return false; }; // parts of something high: scrolled so that this part is in view
  for (const e of ctl) { let h = probe(e); if (h.length) { e.scrollIntoView({block:"center", inline:"center"}); h = probe(e); if (h.length && !reach(e, () => e.getBoundingClientRect(), () => !probe(e).length) && !(e.getBoundingClientRect().height > H * .4 && reach(e, () => ({top:e.getBoundingClientRect().bottom - 20}), () => holds(e, at(e.getBoundingClientRect().left + 20, e.getBoundingClientRect().bottom - 12))))) say("ctl" + name(e), `${name(e)} lies below ${[...new Set(h)].slice(0, 2).join(" and ")}`); }
    if (o.tap && !e.matches(o.small)) { if (!inside(e)) e.scrollIntoView({block:"center", inline:"center"}); const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (holds(e, at(cx, cy))) { const run = (dx, dy) => { let n = 0; while (n < 30 && holds(e, at(cx + dx * (n + 1), cy + dy * (n + 1)))) n++; return n; }, w = r.width >= o.tap ? r.width : run(-1, 0) + run(1, 0) + 1, hh = r.height >= o.tap ? r.height : run(0, -1) + run(0, 1) + 1; const least = o.tap - (e.matches(o.rows) ? 5 : 1); if (w < least || hh < least) say("tap" + name(e).replace(/ ".*/, ""), `${name(e)}: only ${Math.round(w)} x ${Math.round(hh)} px for a tap`); } } }
  back();

  /* 3. every text can be read: nothing lies on it, it is not cut off, it stays inside its button */
  const T = []; for (const r of root) { const w = document.createTreeWalker(r, 4); for (let n; n = w.nextNode();) { const e = n.parentElement; if (n.data.trim() && e && !e.closest("svg,script,style,noscript,option,.vh") && vis(e)) T.push([n, e]); } }
  const lines = n => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter(b => b.width > 2 && b.height > 4); };
  const shown = (b, e) => { for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(s.overflowX + s.overflowY)) { const q = p.getBoundingClientRect(); b = {left:Math.max(b.left, q.left), right:Math.min(b.right, q.right), top:Math.max(b.top, q.top), bottom:Math.min(b.bottom, q.bottom)}; } } return b.right - b.left > 3 && b.bottom - b.top > 5 ? b : null; };
  const beside = (t, x, y) => ![...t.getClientRects()].some(r => x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 1 && y <= r.bottom + 1) && ![...t.children].some(c => { const r = c.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); // only the quiet margin of a button that catches a tap
  const over = (n, e) => { for (const b0 of lines(n)) { const b = shown(b0, e); if (!b) continue; for (const x of [b.left + 2, (b.left + b.right) / 2, b.right - 2]) { const t = at(x, (b.top + b.bottom) / 2); if (!t || beside(t, x, (b.top + b.bottom) / 2)) continue; if (!(e.contains(t) || t.contains(e) || t.closest("label")?.contains(e))) return t; } } return null; };
  for (const [n, e] of T) { if (over(n, e)) { e.scrollIntoView({block:"center"}); const t = over(n, e); if (t && !reach(e, () => e.getBoundingClientRect(), () => !over(n, e))) say("txt" + name(e), `the text "${cut(n.data)}" lies below ${name(t)}`); }
    const btn = e.closest("button,.btn,a.gg,.card,summary"); if (btn) { const q = btn.getBoundingClientRect(); for (const b of lines(n)) if (b.left < q.left - 1 || b.right > q.right + 1) { let p = e, dots = false; for (; p && p !== btn.parentElement; p = p.parentElement) if (getComputedStyle(p).textOverflow === "ellipsis" || getComputedStyle(p).webkitLineClamp !== "none") dots = true; if (!dots) say("out" + name(btn), `the text "${cut(n.data)}" is wider than ${name(btn)}`); } }
    for (let p = e, i = 0; p && i < 3; p = p.parentElement, i++) { const s = getComputedStyle(p); if (/hidden|clip/.test(s.overflowX) && s.textOverflow !== "ellipsis" && s.webkitLineClamp === "none" && !p.closest(".vh") && p.clientWidth > 1) { const q = p.getBoundingClientRect(); if (lines(n).some(b => b.right > q.right + 2 && b.left < q.right || b.bottom > q.bottom + 4 && b.top < q.bottom - 2)) say("cut" + name(p), `the text "${cut(n.data)}" is cut off by ${name(p)}`); } } }
  back();

  /* 4. floating parts keep apart */
  const keep = new Set(["BODY", "MAIN", "HEADER", "HTML"]), F = all("*").filter(e => { if (e.closest("svg") || e.tagName === "DIALOG") return false; const s = getComputedStyle(e); if (e.matches("#zoom,#style,#ver,#tip,#lens,#hud")) return true; if (/fixed|sticky/.test(s.position)) return true; return s.position === "absolute" && (!e.offsetParent || keep.has(e.offsetParent.tagName) || /^(stage|atlas|amap)$/.test(e.offsetParent.id)); }).map(e => { let r = e.getBoundingClientRect(); if (e.matches("#style,#zoom")) { const k = [...e.children].filter(vis).map(c => c.getBoundingClientRect()); if (k.length) r = {left:Math.min(...k.map(b => b.left)), right:Math.max(...k.map(b => b.right)), top:Math.min(...k.map(b => b.top)), bottom:Math.max(...k.map(b => b.bottom))}; } return [e, r]; }).filter(([e, r]) => r.right - r.left > 6 && r.bottom - r.top > 6 && r.right > 0 && r.left < W && !e.matches("#pane,#amap,#alabels,#tback,#confetti,#count,#map,.vh"));
  F.forEach(([a, p], i) => F.slice(i + 1).forEach(([b, q]) => { if (a.contains(b) || b.contains(a)) return; const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w < 2 || h < 2 || o.may.some(([x, y]) => a.matches(x) && b.matches(y) || a.matches(y) && b.matches(x))) return; say("two" + name(a) + name(b), `${name(a)} and ${name(b)} lie on each other, ${Math.round(w)} x ${Math.round(h)} px`); }));

  /* 5. a list that scrolls shows enough of itself, a bar that stays takes not too much */
  for (const e of all("*")) { const s = getComputedStyle(e); if (!/auto|scroll/.test(s.overflowY) || e.scrollHeight < e.clientHeight + 6 || e.matches("#msg,.again")) continue; const r = e.getBoundingClientRect(), h = Math.min(r.bottom, H) - Math.max(r.top, 0); if (h < 118) say("low" + name(e), `only ${Math.round(h)} px of the list ${name(e)} are in view`); }
  if (o.bars) { const f = F.filter(([e, r]) => /fixed|sticky/.test(getComputedStyle(e).position) && r.right - r.left > W * .8 && r.bottom - r.top < H * .9 && !e.matches("#hud,#acard,#teach")), sum = f.reduce((n, [, r]) => n + Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)), 0); if (sum > H * .35) say("bars", `bars that stay take ${Math.round(sum / H * 100)} % of the height`); }

  /* 6. the map: no area is hidden by a button, and what is asked is free */
  const map = document.querySelector("#map"); if (map && !dialogs.length && vis(map) && !document.body.classList.contains("picking")) {
    const m = map.getBoundingClientRect(), pt = ([x, y]) => [x * V.s + V.x + m.left, y * V.s + V.y + m.top], spots = typeof REG !== "undefined" ? Object.entries(REG[mode]).map(([k, v]) => [k, v.l.map(pt)]) : typeof roads !== "undefined" && roads ? [] : KS.filter(k => I[k].l?.length).map(k => [k, I[k].l.map(pt)]);
    const lid = s => [...document.querySelectorAll(s)].filter(vis).map(e => [e, e.getBoundingClientRect()]), on = ([x, y], r) => x > r.left && x < r.right && y > r.top && y < r.bottom, whole = !document.body.classList.contains("teach") && (typeof settled === "undefined" || settled);
    if (whole) { const n = spots.filter(([, l]) => { const first = l[0]; return lid("#zoom button,#vMap,#ver,#tip").some(([, r]) => on(first, r)); }); if (n.length) say("under", `on the map below a button: ${n.map(q => q[0]).slice(0, 6).join(", ")}`); }
    if (typeof Q !== "undefined" && Q && live()) { const ks = Array.isArray(Q.right) ? Q.right : [Q.key]; for (const [k, l] of spots) if (ks.includes(k)) for (const [e, r] of lid("#zoom button,#vMap,#ver,#tip,#lens,#dpill")) if (on(l[0], r)) say("asked", `the area that is asked for (${k}) lies below ${name(e)}`); const h = Math.min(m.bottom, H) - Math.max(m.top, 0); if (o.bars && h < H * .38) say("map", `only ${Math.round(h)} px of the map are in view while a question is asked`); }
  }
  st.remove(); for (const e of lifted) e.style.pointerEvents = ""; back(); return [...bad.values()];
}

/* ---- the states. Each one: [name, what to do, options] ---- */
const js = f => p => p.evaluate(f), tap = s => p => p.evaluate(s => document.querySelector(s).click(), s);
const START = [["start"]], PICK = [["pick", js(() => picker.open()), {scope:"#pick"}]];
const QUIZ = [ // pages with quiz.js
  ["start"], ["area", js(() => { pin(KS[KS.length >> 1]); })], ["search", async p => { await p.evaluate(() => pin(null)); await p.type("#find", "a"); }], ["more", js(() => { const f = document.querySelector("#find"); f.value = ""; f.dispatchEvent(new Event("input", {bubbles:true})); document.querySelectorAll("#panel details").forEach(e => { e.open = true; }); })], ["pick", js(() => picker.open()), {scope:"#pick"}],
  ["ask", js(() => { picker.close(true); begin(); })], ["wrong", js(() => { answer(KS.find(k => ![].concat(Q.right).includes(k) && !Q.solved.has(k) && !I[k].skip)); })],
  ["result", js(() => { while (live()) { answer([].concat(Q.right)[0] ?? Q.key); if (live() && Q.reveal) { answer([].concat(Q.right)[0] ?? Q.key); } if (live()) { clearTimeout(wait); ask(); } } })],
];
const LESSON = [["lesson", async p => { await p.evaluate(() => { document.querySelector("#close")?.click(); document.querySelector("#learn").click(); }); }, {scope:"#teach"}], ["lesson2", tap("#tn"), {scope:"#teach,#stage"}], ["exercise", js(() => { const t = document.querySelector("#ty"); if (t && !t.hidden) t.click(); }), {scope:"#teach,#stage"}]];
const type = (id, t) => [["ask-" + t, js(t => { document.querySelector("#close")?.click(); setType(t); begin(); }), {arg:t}], ["wrong-" + t, js(() => { const k = Q.options ? Q.options.find(k => ![].concat(Q.right).includes(k)) : KS.find(k => ![].concat(Q.right).includes(k)); Q.type === "two" ? answer(null) : answer(k); })]];
const AR = [["start"], ["area", js(() => { pinned = Object.keys(REG[mode])[8]; show(pinned); })], ["more", js(() => { document.querySelectorAll("#panel details").forEach(e => { e.open = true; }); })], ["pick", js(() => picker.open()), {scope:"#pick"}], ["ask", js(() => { picker.close(true); begin(); })], ["wrong", js(() => { const k = Object.keys(REG[mode]).find(k => k !== Q.key); answer(k); })],
  ["result", js(() => { let n = 0; while (live() && n++ < 400) { answer(Q.key); if (live()) { clearTimeout(wait); ask(); } } })]];
const seed = async p => { await p.goto(p.at("states-germany")); await p.evaluate(() => { localStorage["learn.tip"] = "1"; begin(); while (live()) { answer(Q.key); if (live()) { clearTimeout(wait); ask(); } } const L = {}, d = new Date(); for (let i = 1; i < 7; i++) L[new Date(d - i * 864e5).toLocaleDateString("sv")] = [12, 40, 0, 25, 60, 31][i - 1]; localStorage["learn.log"] = JSON.stringify(L); }); await p.goto(p.at("overview")); await z(500); };
const OVER = [["overview", seed], ["country", js(() => { [...document.querySelectorAll(innerWidth > 820 && innerHeight > 500 ? "#alabels button" : "#alist button")].find(b => b.dataset.k === "DE").click(); }), {card:true}], ["search", async p => { await p.keyboard.press("Escape"); await p.type("#q", "ba"); }, {scope:"header"}],
  ["languages", async p => { await p.evaluate(() => { const q = document.querySelector("#q"); q.value = ""; q.dispatchEvent(new Event("input", {bubbles:true})); q.blur(); scrollTo(0, 0); }); await p.click("#lang"); }, {scope:"#langs,#lang"}], ["notes", async p => { await p.keyboard.press("Escape"); await p.mouse.click(4, 4); await p.hover("#me").catch(() => {}); }, {scope:"header"}],
  ["list", js(() => { document.querySelector("[data-v=list]").click(); scrollTo(0, 0); })], ["list-down", js(() => scrollTo(0, 900))], ["profile", js(() => { scrollTo(0, 0); Profile.open(); })], ["points", js(() => document.querySelector("[data-tip=ptip]").click()), {scope:"#ptip"}], ["points-off", js(() => { document.querySelector("[data-tip=ptip]").click(); document.querySelector("#profile").scrollTop = 500; })], ["share", js(() => { document.querySelector("#profile").scrollTop = 0; document.querySelector("#jshare")?.click(); })],
  ["connect", js(() => { document.querySelector("#share")?.close(); document.querySelector("#profile [data-connect]").click(); })]];
const LOOK = [["start"], ["lesson", tap("#learn"), {scope:"#teach"}], ["lesson2", tap("#tn"), {scope:"#teach,#stage"}], ["viewer", js(() => { document.querySelector("#teach .trow img, #teach .pic img, #teach img")?.click(); })]];

const PARTS = {
  area:[["states-germany", [...QUIZ, ...type(0, "name"), ...LESSON], ALL]], codes:[["phone-codes-germany", [...QUIZ, ...LESSON], ALL]], brazil:[["phone-codes-brazil", [...QUIZ, ...type(0, "high")], FEW]],
  argentina:[["phone-codes-argentina", [...AR, ...LESSON], ALL]], vietnam:[["phone-codes-vietnam", [...AR, ...LESSON], FEW]], japan:[["prefectures-japan", [...QUIZ, ...LESSON], ALL]],
  roads:[["highways-usa", QUIZ, FEW], ["road-letters-spain", QUIZ, FEW]], signs:[["highway-signs-usa", [...QUIZ, ...LESSON], FEW], ["clues-india", QUIZ, FEW]],
  world:[["world", [...QUIZ, ...type(0, "flag"), ...type(0, "shape")], ALL], ["writing-world", [...QUIZ, ...LESSON], FEW]], photos:[["pairs-world", QUIZ, FEW], ["bollards-world", [...QUIZ, ...LESSON], FEW], ["road-lines-world", [...PICK, ["ask", js(() => { picker.close(true); begin(); })]], FEW]],
  overview:[["overview", OVER, ALL], ["patch-notes", START, FEW]], viewer:[["poles-world", LOOK, ALL]],
  every:require("fs").readdirSync(path.join(__dirname, "../geoguessr")).filter(f => /^learnable-/.test(f) && !/overview/.test(f)).map(f => [f.slice(10, -5), [...START, ...PICK], ["320x568"]]),
};
const opts = o => ({scope:o?.scope || "", may:MAY, deco:DECO, rows:ROWS, small:SMALL.map(s => s[0]).join(",")});
(async () => {
  const br = await pp.launch(require("./browser.js")), jobs = [], only = states && states.split(",");
  const page = async (size, lang) => { const [w, h] = size.split("x").map(Number), touch = w < 1000, p = await (await br.createBrowserContext()).newPage(); p.er = []; p.on("pageerror", e => p.er.push(e.message)); p.on("dialog", d => d.dismiss()); await p.setViewport({width:w, height:h, isMobile:touch, hasTouch:touch}); await p.evaluateOnNewDocument(l => { window.SYNC_API = "http://127.0.0.1:9"; localStorage.setItem("learn.lang", l); }, lang); p.at = n => `${base}${lang === "en" ? "" : lang + "/"}${n === "patch-notes" ? n : "learnable-" + n}.html`; p.touch = touch; p.tall = h > w; return p; };
  for (const part of parts.split(",")) if (part === "proof") jobs.push(async () => { // what the test has to find
    const p = await page("390x844", "en"); await p.goto(p.at("states-germany")); await z(500); const o = {...opts(), tap:44, bars:true}, say = (l, re, t) => ok(l.some(x => re.test(x)), `found: ${t}${l.some(x => re.test(x)) ? "" : " " + JSON.stringify(l)}`);
    ok(!(await p.evaluate(audit, o)).length, "nothing to find before"); const put = async (css, re, t) => { const s = await p.addStyleTag({content:css}); await z(80); say(await p.evaluate(audit, o), re, t); await s.evaluate(e => e.remove()); };
    await put("#go{position:absolute!important;left:12px;top:44px}", /#go .*lie on each other|lies below #go/, "a button on the title"); await put("header::after{content:'';position:absolute;inset:0;z-index:9}", /#go .*lies below header/, "a cover on the header"); await put("#ver{position:fixed!important;left:0;right:0;bottom:0;width:auto!important;height:330px!important;z-index:50}", /bars that stay/, "a bar that is too high");
    await put("#go{height:24px;min-height:0!important;padding:0 8px!important}#go::after{display:none!important}", /#go .*only/, "a button that is too small"); await put("h1{white-space:nowrap;width:70px;overflow:hidden}", /cut off/, "a text that is cut off"); await put("#zoom{position:absolute!important;left:45%!important;top:300px!important;z-index:4}", /below a button/, "a button on areas of the map"); await put("main{width:460px}", /too wide/, "a page that is too wide");
    await p.evaluate(() => begin()); await z(500); await put("#tip{display:block!important;position:fixed!important;inset:260px 0 0!important}", /asked for .* lies below/, "a cover on the area that is asked for"); await p.close(); });
  else for (const [n, list, on] of PARTS[part]) for (const size of sizes ? sizes.split(",").filter(s => sizes && (on.includes(s) || part !== "every" || true)) : on) for (const lang of langs ? langs.split(",") : ["en", "de"]) jobs.push(async () => {
    const p = await page(size, lang), id = `${n} ${size} ${lang}`; if (n !== "overview") { await p.goto(p.at(n)); await z(450); }
    for (const [state, f, o = {}] of list) { try { if (f) { await f(o.arg ? {evaluate:g => p.evaluate(g, o.arg)} : p); await z(480); } if (only && !only.includes(state)) continue; const l = await p.evaluate(audit, {...opts(o), ...(o.card && !p.tall && size !== "844x390" && size !== "568x320" ? {} : o.card ? {scope:"#acard"} : {}), tap:p.touch ? +(process.env.TAP ?? 44) : 0, bars:p.touch}); ok(!l.length, `${id} ${state} ${l.length ? l.length + ": " : ""}${l.slice(0, +process.env.MOST || 7).join(" | ")}`); if (l.length || process.env.SHOTS) await p.screenshot({path:`${out}/overlap_${id.replace(/ /g, "_")}_${state}.png`}); } catch (e) { ok(false, `${id} ${state} stopped: ${e.message.slice(0, 200)}`); } }
    ok(!p.er.length, `${id}: no errors ${p.er.slice(0, 2)}`); await p.browserContext().close(); });
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; j = jobs.shift();) await j().catch(e => ok(false, "stopped: " + e.message.slice(0, 300))); }));
  await br.close(); console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
