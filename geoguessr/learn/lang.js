/* The language of the page: a flag at the top right, a click on it lists all languages. Loaded in the head, so that who has chosen a language never sees the other one first.
   The English pages are in geoguessr/, the others in geoguessr/<id>/ with the same names, see tools/translate.js. The progress is the same in every language.
   Add a language here once tools/<id>/ is there. flag: drawn 30 x 20 */
"use strict";
(() => {
  const stars = [0, 1, 2, 3, 4].flatMap(r => [...Array(r % 2 ? 4 : 5)].map((_, c) => `<circle cx="${((r % 2 ? 2.7 : 1.5) + c * 2.35).toFixed(2)}" cy="${(1.5 + r * 1.94).toFixed(2)}" r=".62"/>`)).join("");
  const LANGS = [
    {id:"en", name:"English", say:"Language", flag:`<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#b9283b" stroke-width="1.54" d="${[0, 1, 2, 3, 4, 5, 6].map(i => `M0 ${(.77 + i * 3.077).toFixed(2)}h30`).join("")}"/><path fill="#2f3c6e" d="M0 0h12.400v10.770H0z"/><g fill="#fff">${stars}</g>`},
    {id:"de", name:"Deutsch", say:"Sprache", flag:'<path d="M0 0h30v6.700H0z" fill="#1a1a1a"/><path d="M0 6.670h30v6.700H0z" fill="#d8232a"/><path d="M0 13.330h30V20H0z" fill="#f7c91b"/>'}
  ];
  const root = document.documentElement, now = LANGS.find(l => l.id === root.lang) || LANGS[0], file = location.pathname.split("/").pop();
  const to = l => (now.id === "en" ? "" : "../") + (l.id === "en" ? "" : l.id + "/") + file + location.search + location.hash; // the same page with the same address
  let chosen = null; try { chosen = localStorage.getItem("learn.lang"); } catch {}
  const want = LANGS.find(l => l.id === chosen) || (navigator.languages || [navigator.language || ""]).map(s => LANGS.find(l => l.id === s.slice(0, 2).toLowerCase())).find(Boolean); // nothing chosen yet: the first language of the browser that is there. A choice with the flag always wins
  if (want && want !== now && !("both" in root.dataset)) { /* data-both: one page for all languages (move.html) */ root.style.visibility = "hidden"; location.replace(to(want)); return; }

  const flag = l => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${l.flag}</svg>`;
  function start() {
    const head = document.querySelector("header.top > div") || document.querySelector("header"); if (!head) return; const box = document.createElement("div"); box.className = "lang";
    box.innerHTML = `<button id="lang" aria-expanded="false" aria-controls="langs" aria-label="${now.say}: ${now.name}" title="${now.say}: ${now.name}">${flag(now)}</button><div id="langs" role="group" aria-label="${now.say}" hidden>${LANGS.map(l => `<a href="${to(l).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" lang="${l.id}" hreflang="${l.id}" data-lang="${l.id}"${l === now ? ' aria-current="true"' : ""}>${flag(l)}<span>${l.name}</span></a>`).join("")}</div>`;
    head.append(box); const b = box.firstChild, list = box.lastChild, open = on => { list.hidden = !on; b.setAttribute("aria-expanded", on); box.classList.toggle("open", on); };
    b.onclick = () => { if (!document.body.classList.contains("teach")) open(list.hidden); }; // the header is locked during a lesson
    list.onclick = e => {
      const a = e.target.closest("a"); if (!a) return; try { localStorage.setItem("learn.lang", a.dataset.lang); } catch {}
      if (a.dataset.lang === now.id) { e.preventDefault(); open(false); b.focus(); } else a.href = to(LANGS.find(l => l.id === a.dataset.lang)); // the address may have changed since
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
window.SITE = {at:"https://dernamenlosedaniel.github.io/random/geoguessr/", old:"https://dernamenlosedaniel.github.io/random/geoguessr/", next:"https://learnablemaps.com/", notice:false};
document.documentElement.dataset.site = SITE.at === SITE.old ? "old" : "new";
if (SITE.notice && SITE.at === SITE.old) addEventListener("DOMContentLoaded", () => { const s = document.createElement("script"); s.src = "learn/notice.js"; document.head.append(s); });
