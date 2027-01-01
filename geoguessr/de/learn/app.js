/* made by learn/tools/translate.js from learn/app.js and learn/tools/de/, do not edit */
/* The site as an app on a phone: the question on the first visit and the window behind "Install app" in the menu. Only on the start page, so no quiz is ever disturbed. What the phone can do: NAV.app in nav.js
     click   Android: the browser asks, one tap. Chrome allows it after one tap and half a minute on the site, so the question waits that long for it
     steps   the iPhone, Firefox, and Chrome if it has offered nothing by then: only their own menu can do it, so the steps stand here
   On Android the app has the same storage as the browser. On the iPhone it starts empty, so it asks once whether there is progress to bring along (connect.js) */
"use strict";
window.App = (() => {
  const A = NAV.app, $e = (s, e = document) => e.querySelector(s); let d = null, touched = 0;
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-4 4 4M8 10.500H5.500v10h13v-10H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v.01M12 12v.01M12 19v.01" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg>', PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM12 8v8M8 12h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const btn = (k, t, main) => `<button type="button" class="btn${main ? " main" : ""}" data-a="${k}">${t}</button>`, step = (i, t) => `<li>${i}<span>${t}</span></li>`;
  const steps = () => `<ol class="asteps">${A.iphone ? step(SHARE, "Tippe auf „Teilen“") + step(PLUS, "„Zum Home-Bildschirm“") : step(DOTS, "Öffne das Menü des Browsers") + step(PLUS, "„App installieren“ oder „Zum Startbildschirm hinzufügen“")}</ol>`;
  function put(title, say, more, buttons) {
    d?.remove(); d = document.createElement("dialog"); d.id = "app"; d.setAttribute("aria-label", title); d.innerHTML = `<img src="${document.documentElement.lang === "de" ? "../" : ""}learn/app/192.png" alt="" width="76" height="76"><h2>${title}</h2><p>${say}</p>${more}<div class="abtn">${buttons}</div>`; document.body.append(d);
    const own = d; d.onclose = () => { own.remove(); if (d === own) d = null; }; d.onclick = e => { const k = e.target.closest("[data-a]")?.dataset.a; if (k) DO[k](); }; d.onkeydown = e => e.stopPropagation(); d.oncancel = () => no(); d.showModal();
  }
  const no = () => { if (A.said !== "got") A.say(A.inside ? "got" : "no"); }, DO = {
    async get() { const o = A.offer; if (!o) return; d?.close(); A.say("no"); NAV_TOP().INSTALL = null; /* it can be used once */ try { await o.prompt(); if ((await o.userChoice).outcome === "accepted") A.say("got"); } catch {} },
    stay() { no(); d?.close(); }, bring() { A.say("got"); d?.close(); Connect.show(); }, fresh() { A.say("got"); d?.close(); }
  }, NAV_TOP = () => window.SPA?.host || window;
  const played = () => { try { return Object.keys(JSON.parse(localStorage.getItem("learn.log")) || {}).length > 0; } catch { return false; } }; // only then there is something to bring along
  function open() { const c = A.can; if (c) put("Learnable Maps als App", "Eigenes Symbol, Vollbild, kostenlos.", c === "steps" ? steps() + (A.iphone && played() ? `<p class="abring">Dein Fortschritt kommt mit: Die App fragt nach dem 6-stelligen Code aus deinem Profil.</p>` : "") : "", (c === "click" ? btn("get", "App installieren", true) : "") + btn("stay", c === "click" || A.said === null ? "Im Browser bleiben" : "OK")); }
  const hello = () => put("Schon im Browser gespielt?", "Dann nimm deinen Fortschritt mit. Den 6-stelligen Code dafür zeigt der Browser: Profil, „Fortschritt übertragen und synchronisieren“.", "", btn("bring", "Code eingeben", true) + btn("fresh", "Neu anfangen"));

  /* the question comes by itself once: on a quiet start page, nothing else is open, no finger is on the way */
  addEventListener("pointerdown", () => { touched = Date.now(); }, true); const since = Date.now();
  const quiet = () => document.body.dataset.ready && !document.hidden && Date.now() - since > 1500 && Date.now() - touched > 1200 && !$e("dialog[open]") && !$e("#q:focus") && !document.body.classList.contains("covered") && !window.Live?.code && !window.Live?.pick; // not in a lobby or party
  if (A.phone && A.said === null && !location.hash) { const t = setInterval(() => { if (A.said !== null) return clearInterval(t); const ask = A.inside ? A.iphone : A.offer || A.can && (!("onbeforeinstallprompt" in window) || A.iphone || NAV_TOP().performance.now() > 4e4); if (ask && quiet()) { clearInterval(t); if (A.inside) hello(); else open(); } }, 500); }
  if (A.phone && A.inside && !A.iphone) A.say("got");
  return {open, hello};
})();
