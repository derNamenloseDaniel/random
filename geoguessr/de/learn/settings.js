/* made by learn/tools/translate.js from learn/settings.js and learn/tools/de/, do not edit */
/* The settings: every option of the site in one window, the same on every page. Gear in the bar, "Settings" in the menu, #open=settings.
     Settings.open(category)   map, quiz, sound or view (the last one: language, movement)
   Where an option comes from: those of a map and of its quiz stay the elements of that page (#opts and #qopts in quiz.js and map-quiz.js, with all that hangs on them). They are only moved in here, and a row the page hides is not there.
   What holds for the whole site is written here. Every change counts at once, there is nothing to save. What rests during a round is `disabled` by the page, the reason is added here.
   New: for one map a line in #opts or #qopts, for all maps a line in MAP, QUIZ or VIEW below. A background to choose would be a row in VIEW */
"use strict";
window.Settings = (() => {
  const $e = (s, e = document) => e.querySelector(s), narrow = matchMedia("(max-width:820px),(max-height:500px)"), read = k => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const day = () => !!$e("#dpage"); // the quiz of the day is the same for everybody: nothing of its own to choose
  const tick = (id, text, on, say = "") => `<label class="ck"><input type="checkbox" id="${id}"${on ? " checked" : ""}> <span>${text}${say ? `<small>${say}</small>` : ""}</span></label>`;
  const either = (name, title, l) => `<fieldset class="sseg"><legend>${title}</legend><div>${l.map(([v, t, lang]) => `<label${lang ? ` lang="${lang}"` : ""}><input type="radio" name="${name}" value="${v}"><span>${t}</span></label>`).join("")}</div></fieldset>`;

  /* ================ what holds everywhere ================ */
  /* place names: localStorage["learn.places"] is "game" or not there. names.js reads it, draws the names of the map, and hears the event "places" on window after every change */
  const MAP = () => `<fieldset class="sgroup"><legend>Ortsnamen</legend>${tick("oPlaces", "Wie in GeoGuessr", read("learn.places") === "game", "Englischer Name, darunter die Schreibweise vor Ort: Moscow, Москва")}</fieldset>`;
  const QUIZ = () => window.Live ? tick("oBubbles", "Nachrichten während der Runde zeigen", read("learn.bubbles") !== "0") : "";
  const VIEW = () => either("slang", "Sprache", [...document.querySelectorAll("#langs a")].map(a => [a.dataset.lang, a.innerHTML, a.lang])) + tick("oLively", "Animationen", NAV.lively());
  const ALL = [["map", "maps", "Karte"], ["quiz", "next", "Quiz"], ["sound", "sound", "Ton"], ["view", "seen", "Anzeige"]];

  let d = null, at = "map", then = null; const part = k => $e(`section[data-set="${k}"]`, d), there = k => !part(k).hidden;
  function build() {
    d = document.createElement("dialog"); d.id = "settings"; d.setAttribute("aria-labelledby", "sname");
    d.innerHTML = `<header><h2 id="sname">Einstellungen</h2><button type="button" class="x" aria-label="Schließen" title="Schließen">×</button></header><div class="sall"><nav aria-label="Einstellungen">${ALL.map(([k, p, t]) => `<button type="button" data-to="${k}">${NAV.pic(p)}<span>${t}</span></button>`).join("")}</nav><div class="sbody">${ALL.map(([k, , t]) => `<section data-set="${k}" aria-labelledby="sn-${k}"><h3 id="sn-${k}">${t}</h3></section>`).join("")}</div></div>`;
    const put = (k, html) => part(k).insertAdjacentHTML("beforeend", html), take = (k, from) => { const e = $e(from); if (e && !day()) part(k).append(...e.children); };
    if ($e("#vMap") && !day()) put("map", either("smap", "Welche Karte", [["", typeof AREAMAP === "string" ? AREAMAP : "Lernkarte"], ["1", "Straßenkarte"]])); put("map", MAP()); take("map", "#opts"); take("quiz", "#qopts"); put("quiz", QUIZ()); if (window.Sound?.html) put("sound", Sound.html()); put("view", VIEW());
    document.body.append(d); d.onclick = press; d.onchange = change; d.onkeydown = keys; d.onclose = () => { const f = then; then = null; NAV.leave(f); };
    new MutationObserver(() => { if (d.open) fill(); }).observe(document.body, {attributes:true, attributeFilter:["class"]}); // a round begins or ends
  }
  /* the state of the page: which rows are there, which of them rest */
  function fill() {
    const m = $e("[name=smap]", d)?.closest("fieldset"), road = document.body.classList.contains("road"), run = typeof live === "function" && !!live(); if (m) { m.hidden = $e("#vMap").hidden || !!$e("#style")?.hidden; for (const i of m.querySelectorAll("input")) { i.checked = !!i.value === road; i.disabled = run; } }
    for (const i of d.querySelectorAll("[name=slang]")) i.checked = i.value === (document.documentElement.lang || "en");
    for (const e of d.querySelectorAll(".ck,.sseg,#barerow")) { const off = !!$e(":disabled", e) && !e.closest(".snd"), w = $e(".swhy", e); if (off && !w) e.insertAdjacentHTML("beforeend", '<small class="swhy">Nicht während einer Runde</small>'); else if (!off) w?.remove(); }
    for (const [k] of ALL) { const e = part(k); e.hidden = ![...e.children].some(c => c.tagName !== "H3" && !c.hidden); $e(`[data-to=${k}]`, d).hidden = e.hidden; }
    if (!there(at)) at = ALL.map(a => a[0]).find(there); for (const [k] of ALL) { part(k).classList.toggle("on", k === at); $e(`[data-to=${k}]`, d).setAttribute("aria-pressed", k === at); }
  }
  function open(k) {
    if (!d) build(); if (d.open) return; if (k) at = k; fill(); const small = narrow.matches; d.showModal(); if (small) { NAV.keep(() => d.close()); $e(".sbody", d).scrollTop = k ? part(at).offsetTop : 0; } else $e(`[data-to=${at}]`, d).focus();
  }
  function press(e) {
    if (e.target.closest(".x")) return d.close(); const b = e.target.closest("[data-to]"); if (b) { at = b.dataset.to; fill(); $e(".sbody", d).scrollTop = 0; return; }
    if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } else setTimeout(fill); // focus mode and the like: a button of the page
  }
  function change(e) {
    const {id, name, value, checked} = e.target;
    if (id === "oPlaces") { keep("learn.places", checked ? "game" : null); dispatchEvent(new CustomEvent("places")); }
    else if (id === "oLively") { keep("learn.lively", checked ? 1 : 0); NAV.still(); }
    else if (id === "oBubbles") keep("learn.bubbles", checked ? 1 : 0);
    else if (name === "smap") $e("#vMap").click();
    else if (name === "slang") { then = () => $e(`#langs [data-lang="${value}"]`).click(); return d.close(); } // the same page in the other language
    fill();
  }
  function keys(e) {
    e.stopPropagation(); /* the keys of the map below */ const l = [...d.querySelectorAll("[data-to]")].filter(b => !b.hidden), i = l.indexOf(document.activeElement), n = {ArrowDown:1, ArrowUp:-1}[e.key]; if (i < 0 || !n) return;
    e.preventDefault(); const b = l[(i + n + l.length) % l.length]; b.focus(); b.click();
  }
  return {open, close:() => d?.open && d.close()};
})();
