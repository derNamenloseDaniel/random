/* Every page that a test opens is read all the time, and at the end each English text on a German page is a FAIL (and German on an English one).
   No test has to do anything for it: browser.js, which all of them take for the start, puts this into every page. See "One language on a page" in geoguessr/learn/QUIZ.md
   What is read: every text that is ever put into the page, shown or not, title, aria-label, alt, placeholder and so on, texts drawn on a canvas, notifications, what is shared or copied, questions of the browser.
   What is English: tools/english.js. What may stay: names from tools/de/not_text.txt, and FREE here. A new entry only for what nobody would translate. */
const path = require("path"), fs = require("fs"), tools = path.join(__dirname, "../geoguessr/learn/tools");

/* texts that are the same in every language: names of people in the tests, brands, real street signs, licenses, names of songs */
const FREE = ["Di", "Do", "Bar" /* the port in Montenegro */, "Cloak of Darkness", "Isle of Man", "Tel Aviv", "Port Elizabeth", "Palma de Mallorca", "Mobile" /* the city in Alabama */, "Wallis", "Start in" /* a noun: "Start in 3" */, "The learnable maps have moved", "Go to the new address" /* moved.html of the old address, for a moment: leave.js puts the German words there */, require(path.join(tools, "site.js")).at.replace(/^https:\/\/|\/$/g, "") /* the address of the site, drawn on a shared picture */];

function reader() { // runs in the page, before its own scripts
  const say = window.learnSays; if (!say || window.learnReads) return; Object.defineProperty(window, "learnReads", {value:true});
  const seen = new Set(), ATTR = ["title", "aria-label", "alt", "placeholder", "aria-description", "aria-roledescription", "aria-valuetext", "data-gain", "label"], root = () => document.documentElement?.lang || "";
  const where = e => { const o = []; for (; e && e.tagName && o.length < 3; e = e.parentElement) o.unshift(e.tagName.toLowerCase() + (e.id ? "#" + e.id : e.getAttribute("class") ? "." + e.getAttribute("class").trim().split(/\s+/).slice(0, 2).join(".") : "")); return o.join(" > "); };
  const tell = (text, e, kind) => {
    if (e?.closest?.(".emolist li")) return; // what one types for an emoji is the same in every language, ":heart_eyes:"
    if (typeof text !== "string" || !/\p{L}{2}/u.test(text)) return;
    const el = e && e.nodeType === 1 ? e : null, own = el?.closest("[lang]"), lang = own && own !== document.documentElement ? own.lang : root(), key = lang + "\n" + text;
    if (seen.has(key)) return; seen.add(key); say(JSON.stringify([lang, text, kind || where(el), location.href]));
  };
  const places = () => { try { return localStorage["learn.places"] === "game"; } catch { return false; } };
  const attrs = e => {
    for (const a of ATTR) if (e.hasAttribute(a)) tell(e.getAttribute(a), e, `${where(e)} ${a}`);
    if (e.tagName === "META" && /description|title/.test(e.name || e.getAttribute("property"))) tell(e.content, null, "meta " + (e.name || e.getAttribute("property")));
    if (e.tagName === "INPUT" && /^(button|submit|reset)$/.test(e.type)) tell(e.value, e);
  };
  const read = n => {
    if (n.nodeType === 3) { const p = n.parentElement, next = n.nextSibling; if (!p || /^(script|style)$/i.test(p.tagName)) return; if (p.closest("text") && places()) return; // names on the map in English and in the letters of the country: asked for in the settings, places_names_test.js reads them
      if (p.tagName === "NOSCRIPT") return tell(n.data.replace(/<[^>]*>/g, " "), p); // its tags are text to a browser with scripts
      tell(p.localName === "text" && p.parentElement?.querySelectorAll("text").length > 1 ? [...p.parentElement.querySelectorAll("text")].map(e => e.textContent).join(" ") /* a name in two lines on the map */ : /^\s*\S+ $/.test(n.data) && next?.nodeType === 1 && next.matches(".ref") ? n.data + next.textContent /* North <span>Cotabato</span> */ : n.data, p); return; }
    if (n.nodeType !== 1 && n.nodeType !== 9) return; if (n.nodeType === 1) attrs(n);
    const w = document.createTreeWalker(n, 5); while (w.nextNode()) { const x = w.currentNode; if (x.nodeType === 1) attrs(x); else read(x); }
  };
  new MutationObserver(l => { for (const m of l) if (m.type === "childList") m.addedNodes.forEach(read); else if (m.type === "attributes") attrs(m.target); else read(m.target); })
    .observe(document, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:[...ATTR, "content", "value"]}); read(document);
  const wrap = (o, k, f) => { const was = o?.[k]; if (typeof was === "function") o[k] = function (...a) { try { f(...a); } catch {} return was.apply(this, a); }; };
  for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) for (const k of ["fillText", "strokeText"]) wrap(C?.prototype, k, t => tell(String(t), null, "drawn on a canvas"));
  for (const k of ["alert", "confirm", "prompt"]) wrap(window, k, t => tell(String(t), null, k + "()"));
  wrap(window.Navigator?.prototype, "share", d => { tell(d?.title, null, "shared"); tell(d?.text, null, "shared"); }); wrap(window.Clipboard?.prototype, "writeText", t => tell(t, null, "copied"));
  wrap(window.ServiceWorkerRegistration?.prototype, "showNotification", (t, o) => { tell(t, null, "notification"); tell(o?.body, null, "notification"); });
  if (window.Notification) window.Notification = new Proxy(window.Notification, {construct(N, a) { tell(a[0], null, "notification"); tell(a[1]?.body, null, "notification"); return new N(...a); }});
}

const texts = new Map(), pages = new Set(); let reading = false;
function take([lang, text, where, url]) {
  if (/\/learn\/tools\//.test(url)) return; // pages for us, no player sees them
  const page = url.replace(/^.*?\/(?=((go\/)?de\/)?[^/]*$)/, "").slice(0, 90), k = lang + "\n" + text; if (lang === "de") pages.add(page.split(/[?#]/)[0]);
  if (!texts.has(k)) texts.set(k, {lang, text, where, page});
}

/* Names that are the same in German: the parts of not_text.txt that belong to pages, not to scripts. [[name, page]]. A town called "Back" is only on its own map no English, any other name everywhere */
function names() {
  const o = new Map(); let at = "";
  for (const l of fs.readFileSync(path.join(tools, "de/not_text.txt"), "utf8").split(/\r?\n/)) if (/^## /.test(l)) at = /\.js$/.test(l) ? "" : l.slice(3).replace(/^data /, ""); else if (at && l && !/^# /.test(l)) {
    const t = l.replace(/^\d+x /, ""), own = !/ /.test(t); if ((/\p{Lu}/u.test(t) || at === "made pages") && /\p{L}{2}/u.test(t) && !/\.\.\.#\w{6}$/.test(t)) { const k = own ? at : "*"; if (!o.has(k)) o.set(k, []); o.get(k).push(t); }
  }
  const w = { LEARN_DATA: { layers: {} } }; w.window = w; require("vm").runInNewContext(fs.readFileSync(path.join(tools, "../data/world-cities.js"), "utf8"), w); const l = new Set(JSON.stringify(w.LEARN_DATA).match(/(?<="n":")[^"]+/g)); if (l.size < 500) throw Error("tests/language.js: no names of cities in world-cities.js any more"); o.set("cities-world", [...l]); // there every city has the name of its signs
  return o;
}
const DEUTSCH = /(^|[^\p{L}-])(und|ist|nicht|mit|für|dein|deine|deinen|kannst|wird|noch|Karte|Karten|Runde|Runden|Punkte|Freunde|Einstellungen|Klick|zurück)(?![\p{L}-])/u;
function judge() { // [[text, why, where, page, lang]]
  const en = require(path.join(tools, "english.js"))("de"), N = names(), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), rx = l => new RegExp(`(?<![\\p{L}\\d])(?:${[...l].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\d])`, "gu"), made = new Map(), bad = [];
  const free = page => { const id = page.replace(/^(go\/)?(de\/)?(learnable-)?/, "").replace(/\.html.*/, ""), key = [...N.keys()].filter(k => id === k || id.startsWith(k + "-")).sort((a, b) => b.length - a.length)[0] || ""; if (!made.has(key)) made.set(key, rx([...FREE, ...N.get("*"), ...(N.get(key) || [])])); return made.get(key); };
  const ask = (lang, t) => lang === "de" ? en(t) : lang === "en" && DEUTSCH.test(t) ? "German" : "";
  for (const {lang, text, where, page} of texts.values()) { let why = ask(lang, text); if (!why) continue; const rest = text.replace(free(page), " "); if (rest !== text) why = ask(lang, rest); if (why) bad.push([text, why, where, page, lang]); }
  return bad;
}

/* puts the reader into every page of this puppeteer, windows opened by a page too. If that does not work any more, no test starts */
function watch(lib) {
  const {CdpPage} = require(path.join(path.dirname(require.resolve(lib)), "cdp/Page.js")), was = CdpPage?._create;
  if (typeof was !== "function") throw Error("tests/language.js: this version of puppeteer makes its pages in another way, so nobody would read them. Look for what replaced CdpPage._create");
  CdpPage._create = async function (client, ...a) {
    client.on("Runtime.bindingCalled", e => { if (e.name === "learnSays") take(JSON.parse(e.payload)); }); await client.send("Runtime.addBinding", {name:"learnSays"});
    const p = await was.call(this, client, ...a), go = p.goto; await p.evaluateOnNewDocument(reader); if (process.env.PLACES) await p.evaluateOnNewDocument(v => { try { localStorage["learn.places"] = v; } catch {} }, process.env.PLACES); /* PLACES=game node run.js overlap_2: any test with the names of GeoGuessr on the maps */ await p.evaluate(reader).catch(() => {}); // a window that a page has opened is already there
    p.goto = function (url, ...x) { if (/\/de\//.test(url)) reading = true; return go.call(this, url, ...x); }; return p;
  };
  process.on("exit", code => {
    const bad = judge(), n = [...texts.values()].filter(t => t.lang === "de").length, say = s => fs.writeSync(1, s + "\n");
    if (process.env.TEXTS) fs.writeFileSync(process.env.TEXTS, JSON.stringify([...texts.values()], null, 1)); // everything that was read, to look at it
    for (const [text, why, where, page, lang] of bad.slice(0, 60)) say(`FAIL ${lang === "de" ? "not German" : "not English"}: ${JSON.stringify(text.trim().slice(0, 200))} (${why}) in ${where}, ${page}`);
    if (bad.length > 60) say(`FAIL and ${bad.length - 60} more`);
    if (reading && !n && !code) { say("FAIL not one text was read on the German pages: tests/language.js does not work any more"); process.exitCode = 1; }
    if (bad.length) { say("     Translate it in learn/tools/de/ (see QUIZ.md), or if it is a name: FREE in tests/language.js"); process.exitCode = 1; } else if (n) say(`ok   only German: ${n} texts on ${pages.size} pages`);
  });
}
module.exports = {watch, judge, texts, FREE};
if (/_test\.js$/.test(require.main?.filename || "")) watch(process.argv[2]);
