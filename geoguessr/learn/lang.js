/* The language of the page: a flag at the top right, a click on it lists all languages. Loaded in the head, so that who has chosen a language never sees the other one first.
   The English pages are in geoguessr/, the others in geoguessr/<id>/ with the same names, see tools/translate.js. The progress is the same in every language.
   Add a language here once tools/<id>/ is there. flag: drawn 30 x 20 */
"use strict";
/* The logo: the pin with the cap, for some weeks dressed for the season. Drawn in learn/logo/ (all the same size, made by tools/logo/), the small one is the icon of the tab */
window.CRAWLER = /(google|bing|apple|duckduck|yandex|seznam|petal)bot|google-inspectiontool|baiduspider|slurp/i.test(navigator.userAgent); /* a search engine reads the page: everything is the same, only the address and the title stay as they are. It takes an address that a script changes for a redirect, and its browser speaks English: without this no German page and hardly a quiz is found (December 2026) */
window.newYear = () => { const d = new Date(window.LEARN_DAY || Date.now()), m = d.getMonth(), n = d.getDate(); return m === 11 && n === 31 || !m && n === 1; }; // December 31 and January 1, by the clock of the player: the pin with the paper horn, fireworks
window.LEARN_LOGO = (() => {
  const dir = new URL("logo/", document.currentScript.src).href, d = new Date(window.LEARN_DAY || Date.now()), day = (d.getMonth() + 1) * 100 + d.getDate(), in_ = (a, b) => day >= a && day <= b;
  const s = newYear() ? "-newyear" : day >= 1201 || day <= 131 ? "-winter" : in_(320, 430) ? "-spring" : in_(701, 831) ? "-summer" : in_(1025, 1031) ? "-halloween" : in_(922, 1115) ? "-autumn" : "";
  if (s) addEventListener("DOMContentLoaded", () => { const l = document.querySelector("link[rel=icon]"); if (l) l.href = `${dir}icon${s}.svg`; });
  window.LEARN_HEAD = `<img class="head" src="${dir}icon${s}.svg" width="40" height="40" alt="">`; // only the pin with the cap
  return `<img class="logo" src="${dir}logo${s}.svg" width="883" height="128" alt="Learnable maps">`;
})();
/* A script or style of the page that does not arrive (GitHub Pages answers 503 now and then) would leave an empty page. It is asked for again, past the cache, and the page is loaded again
   as soon as it is there, at most twice a minute. If it does not come, a line with a button says so. First in this file, because everything after it can fail. Files that are loaded later look after themselves */
(() => {
  let busy = false; const KEY = "learn.retry", wait = ms => new Promise(r => setTimeout(r, ms)), T = document.documentElement.lang === "de" ? ["Die Seite wurde nicht ganz geladen.", "Neu laden"] : ["The page did not load completely.", "Reload"];
  const say = () => { const d = document.createElement("div"), b = document.createElement("button"); d.id = "broken"; d.setAttribute("role", "alert"); d.style.cssText = "position:fixed;inset:auto 16px 16px;z-index:9999;margin:auto;max-width:420px;padding:14px 16px;border-radius:14px;background:#fff;color:#111;font:600 16px/1.4 system-ui,sans-serif;box-shadow:0 8px 40px #0009;display:flex;gap:12px;align-items:center;justify-content:space-between";
    d.append(T[0]); b.textContent = T[1]; b.style.cssText = "font:inherit;padding:10px 16px;min-height:44px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;cursor:pointer"; b.onclick = () => location.reload(); d.append(b); (document.body || document.documentElement).append(d); };
  addEventListener("error", async e => {
    const s = e.target, url = s?.tagName === "SCRIPT" ? s.src : s?.tagName === "LINK" && s.rel === "stylesheet" ? s.href : ""; if (!url || busy || s.onerror || document.readyState === "complete" || !url.startsWith(location.origin + "/")) return; busy = true;
    let was = []; try { was = (JSON.parse(sessionStorage.getItem(KEY)) || []).filter(t => Date.now() - t < 6e4); } catch {}
    for (const ms of was.length < 2 ? [300, 1000, 2000, 4000, 8000] : []) { await wait(ms); try { if (!(await fetch(url, {cache:"reload"})).ok) continue; sessionStorage.setItem(KEY, JSON.stringify([...was, Date.now()])); return location.reload(); } catch {} }
    say();
  }, true);
})();
if (/^http/.test(location.protocol)) for (const f of ["", "-italic"]) { const l = document.createElement("link"); Object.assign(l, {rel:"preload", as:"font", type:"font/woff2", crossOrigin:"", href:new URL(`fonts/nunito-latin${f}.woff2`, document.currentScript.src).href}); document.head.append(l); } // the letters of theme.css: ready before the first text is drawn, so that nothing moves (not from disk, where browsers refuse it)
(() => {
  const stars = [0, 1, 2, 3, 4].flatMap(r => [...Array(r % 2 ? 4 : 5)].map((_, c) => `<circle cx="${((r % 2 ? 2.7 : 1.5) + c * 2.35).toFixed(2)}" cy="${(1.5 + r * 1.94).toFixed(2)}" r=".62"/>`)).join("");
  const LANGS = [
    {id:"en", name:"English", say:"Language", flag:`<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#b9283b" stroke-width="1.54" d="${[0, 1, 2, 3, 4, 5, 6].map(i => `M0 ${(.77 + i * 3.077).toFixed(2)}h30`).join("")}"/><path fill="#2f3c6e" d="M0 0h12.400v10.770H0z"/><g fill="#fff">${stars}</g>`},
    {id:"de", name:"Deutsch", say:"Sprache", flag:'<path d="M0 0h30v6.700H0z" fill="#1a1a1a"/><path d="M0 6.670h30v6.700H0z" fill="#d8232a"/><path d="M0 13.330h30V20H0z" fill="#f7c91b"/>'}
  ];
  const root = document.documentElement, now = LANGS.find(l => l.id === root.lang) || LANGS[0], file = () => location.pathname.split("/").pop();
  window.LEARN_PAGE = root.dataset.page || file(); // the name of the page. The address says something else as soon as a view is open (world-side.html, see "the address" in history.js), so nothing else asks location for it
  const to = l => (now.id === "en" ? "" : "../") + (l.id === "en" ? "" : l.id + "/") + file() + location.search + location.hash; // the same page with the same address
  let chosen = null; try { chosen = localStorage.getItem("learn.lang"); } catch {}
  const want = LANGS.find(l => l.id === chosen) || (navigator.languages || [navigator.language || ""]).map(s => LANGS.find(l => l.id === s.slice(0, 2).toLowerCase())).find(Boolean); // nothing chosen yet: the first language of the browser that is there. A choice with the flag always wins
  if (want && want !== now && !CRAWLER && !("both" in root.dataset)) { /* data-both: one page for all languages (move.html) */ root.style.visibility = "hidden"; location.replace(to(want)); return; }

  const flag = l => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${l.flag}</svg>`;
  function start() {
    const head = document.querySelector("header.top > div") || document.querySelector("header"); if (!head) return; const box = document.createElement("div"); box.className = "lang";
    box.innerHTML = `<button id="lang" aria-expanded="false" aria-controls="langs" aria-label="${now.say}: ${now.name}" title="${now.say}: ${now.name}">${flag(now)}</button><div id="langs" role="group" aria-label="${now.say}" hidden>${LANGS.map(l => `<a href="${to(l).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" lang="${l.id}" hreflang="${l.id}" data-lang="${l.id}"${l === now ? ' aria-current="true"' : ""}>${flag(l)}<span>${l.name}</span></a>`).join("")}</div>`;
    head.append(box); const b = box.firstChild, list = box.lastChild, open = on => { if (on) for (const a of list.children) a.href = to(LANGS.find(l => l.id === a.dataset.lang)); /* the address may have changed since */ list.hidden = !on; b.setAttribute("aria-expanded", on); box.classList.toggle("open", on); };
    b.onclick = () => { if (!document.body.classList.contains("teach")) open(list.hidden); }; // the header is locked during a lesson
    list.onclick = e => {
      const a = e.target.closest("a"); if (!a) return; try { localStorage.setItem("learn.lang", a.dataset.lang); } catch {}
      if (a.dataset.lang === now.id) { e.preventDefault(); open(false); b.focus(); } else a.href = to(LANGS.find(l => l.id === a.dataset.lang));
    };
    addEventListener("pointerdown", e => { if (!list.hidden && !box.contains(e.target)) open(false); }, true);
    addEventListener("keydown", e => { if (e.key === "Escape" && !list.hidden) { e.stopImmediatePropagation(); open(false); b.focus(); } }, true);
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();

/* The one place for the address of the site. Everything else reads it from here: the scripts, the tools (tools/site.js) and the tests. How to move: MOVE.md
   at: where the site is now. The move is this one value: at:"https://learnablemaps.com/"
   old: where it was before, progress may only come from there. It stays the same for good
   next: where it goes   notice: true = the old site says that it is going to move (notice.js) */
window.SITE = {at:"https://learnablemaps.com/", old:"https://dernamenlosedaniel.github.io/random/geoguessr/", next:"https://learnablemaps.com/", notice:false};
if (location.protocol === "http:" && SITE.at.startsWith(`https://${location.host}/`)) location.replace("https:" + location.href.slice(5)); // progress lies in the browser, for http and https apart
document.documentElement.dataset.site = SITE.at === SITE.old ? "old" : "new";
if (SITE.notice && SITE.at === SITE.old) addEventListener("DOMContentLoaded", () => { const s = document.createElement("script"); s.src = "learn/notice.js"; document.head.append(s); });
