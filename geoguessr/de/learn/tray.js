/* made by learn/tools/translate.js from learn/tray.js and learn/tools/de/, do not edit */
/* The friends on the right of the start page, only on wide screens (from 1500 px): a slim bar with their pictures, who is online first. It opens to the list with a search; unpinned it lies above the page and a click beside it closes it, pinned it has its own place and stays.
   No list of its own: everything comes from friends.js (Friends.kit), which calls Tray.paint() whenever the store told something, and does what is pressed (Friends.press). The styles are in tray.css.
   learn.tray  1: pinned */
"use strict";
window.Tray = (() => {
  const K = Friends.kit; if (!K) return null; // robots have no friends
  const wide = matchMedia("(min-width:1500px)"), body = document.body, $e = (s, e = document) => e.querySelector(s), svg = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const TWO = "M9 11.500a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 11.300a3.300 3.300 0 1 0-1.300-6.300M17.500 14.300c2.400.6 4 2.700 4 5.700", PLUS = "M12 5v14M5 12h14", PIN = "M9 4h6l-.8 6.500 3.300 3.500h-11l3.300-3.500zM12 14v6.500";
  let e = null, open = false, pinned = false, word = "", on = null; try { pinned = localStorage.getItem("learn.tray") === "1"; } catch {}
  const abc = (a, b) => K.nameOf(a).localeCompare(K.nameOf(b)), both = () => { const l = K.friends().sort(abc); return [l.filter(p => p.on), l.filter(p => !p.on)]; };

  /* ---- slim: only the pictures. The name and what they do are in the title ---- */
  function slim() {
    const [a, b] = both(), n = K.waiting().length, say = `Freunde, ${a.length} online`; return `<button type="button" class="topen" data-t="open" aria-expanded="false" title="${say}" aria-label="${say}">${svg(TWO)}<b>${a.length}</b>${n ? `<i class="hot" aria-hidden="true">${n}</i>` : ""}</button><div class="tpics">${[...a, ...b].map(p => { const t = `${K.esc(K.nameOf(p))}, ${K.at(p)}${K.said(p.no) ? `, ${K.said(p.no)}` : ""}`; return `<button type="button" class="tpic${p.on ? "" : " off"}" data-f="${K.unread(p.no) ? "write" : "show"}" data-no="${p.no}" title="${t}" aria-label="${t}"><span class="fface">${K.face(p.card)}${K.dot(p)}</span>${K.badge(p.no)}</button>`; }).join("")}</div><button type="button" class="tadd" data-f="add" title="Freund hinzufügen" aria-label="Freund hinzufügen">${svg(PLUS)}</button>`;
  }
  /* ---- open: head and search stay, only the list below is drawn again ---- */
  const head = () => `<header><h2>Freunde</h2><button type="button" class="ic" data-f="add" title="Freund hinzufügen" aria-label="Freund hinzufügen">${svg(PLUS)}</button><button type="button" class="ic" data-t="pin" aria-pressed="${pinned}" title="Offen lassen" aria-label="Offen lassen">${svg(PIN)}</button><button type="button" class="x" data-t="shut" title="Schließen" aria-label="Schließen">×</button></header><input type="search" class="tfind" placeholder="Suchen" aria-label="Deine Freunde durchsuchen" autocomplete="off"><div class="tlist friends"></div>`;
  function list() {
    const all = both(), has = all[0].length + all[1].length, w = word.trim().toLowerCase(), hit = p => !w || K.nameOf(p).toLowerCase().includes(w) || p.no.startsWith(w), [a, b] = all.map(l => l.filter(hit)), part = (t, l) => l.length ? `<h3>${t} <em>${l.length}</em></h3><ul>${l.map(K.friend).join("")}</ul>` : "", asks = w ? "" : K.waiting().join("");
    return `${K.note ? `<p class="fnote" role="status">${K.note}</p>` : ""}${asks ? `<ul>${asks}</ul>` : ""}${part("Online", a)}${part("Offline", b)}${!has && !asks ? '<p class="soft">Seht, wer online ist, schreibt euch und spielt Duelle.</p><button type="button" class="btn main" data-f="add">Freund hinzufügen</button>' : has && !a.length && !b.length ? '<p class="soft">Niemand mit diesem Namen.</p>' : ""}`;
  }
  function paint() {
    if (!e) return; if (!open) K.put(e, slim()); else { $e(".tfind", e).hidden = K.friends().length < 6; K.put($e(".tlist", e), list()); }
    const now = new Set(both()[0].map(p => p.no)); if (on) for (const no of now) if (!on.has(no)) NAV.move(e.querySelectorAll(`[data-no="${no}"] .fdot`), "m-gain"); on = now; // who has just come: the dot jumps in, the list does not
  }
  const place = () => { body.classList.toggle("tray", !!e); body.classList.toggle("pinned", !!e && pinned); };
  function show(v, hand) { // hand: somebody did it, so it moves and the focus goes along
    open = v; word = ""; e.was = null; e.classList.toggle("open", v); e.innerHTML = v ? head() : ""; paint(); place(); if (!hand) return;
    if (v) { NAV.move(e, "m-side"); NAV.move([...e.querySelectorAll(".tlist ul")].slice(0, 2), "m-list"); } $e(v ? "[data-t=shut]" : "[data-t=open]", e).focus({preventScroll:true});
  }
  const pin = v => { pinned = v; try { v ? localStorage.setItem("learn.tray", 1) : localStorage.removeItem("learn.tray"); } catch {} place(); $e("[data-t=pin]", e)?.setAttribute("aria-pressed", v); };
  function press(v) {
    const b = v.target.closest("button"); if (!b) return; const t = b.dataset.t; if (t === "open") return show(true, true); if (t === "shut") { pin(false); return show(false, true); } if (t === "pin") return pin(!pinned); if (b.dataset.f) Friends.press(b);
  }
  function start() { // comes and goes with the width of the window
    if (wide.matches === !!e) return; if (e) { e.parentNode.remove(); e = null; open = false; return place(); }
    const box = document.createElement("aside"); box.className = "tbox"; box.setAttribute("aria-label", "Freunde"); box.innerHTML = '<div id="tray"></div>'; e = box.firstChild; e.onclick = press; e.oninput = v => { if (v.target.matches(".tfind")) { word = v.target.value; paint(); } }; e.onkeydown = v => { if (v.key === "Escape" && open && !(v.target.matches(".tfind") && word)) { v.stopPropagation(); if (!pinned) show(false, true); } };
    $e("body>header").after(box); on = null; show(pinned);
  }
  addEventListener("pointerdown", v => { if (open && !pinned && !e.contains(v.target) && !v.target.closest("dialog,.fbell")) show(false); }, true);
  start(); wide.addEventListener("change", start); return {paint};
})();
