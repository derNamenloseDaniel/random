/* The old site after the move: hands the progress over to the new address and leads there. old-site.js puts this file together with sync.js into leave.js of the old site.
   In front of it stand SITE (the addresses), LEARN_CATALOG (only the stores of the maps) and withSync() (sync.js, runs only when it is needed: a normal visit talks to nobody).
   PAGE = {to: this page on the new site, lang, hub: 1 on moved.html}
   Nothing here is ever deleted. learn.moved = {at, sum: what the progress looked like then, k: the key that was handed over}: as long as nothing changes, the next visit goes straight on */
"use strict";
(() => {
  try { if (parent !== window && parent.SPA) return; } catch {} // in the frame of a page that was open before the move (learn/spa.js): that one loads this address as a whole page. In a frame nothing can be handed over
  const NEW = new URL(SITE.next), OLD = new URL(SITE.old), LIMIT = 30000, P = window.PAGE, $ = s => document.querySelector(s), here = new URLSearchParams(location.search);
  const T = {wait:["One moment, your progress comes along…", "Einen Moment, dein Fortschritt kommt mit…"], take:["Take my progress along", "Meinen Fortschritt mitnehmen"], again:["Transfer again", "Noch einmal übertragen"], done:["Your progress was transferred.", "Dein Fortschritt wurde übertragen."], file:["Save as file", "Als Datei speichern"], filet:["Your browser opened no window. Save your progress as a file and load it on the new site: profile, “Transfer and sync progress”.", "Dein Browser hat kein Fenster geöffnet. Speichere deinen Fortschritt als Datei und lade sie auf der neuen Seite: Profil, „Fortschritt übertragen und synchronisieren“."]}, t = k => T[k][P.lang === "de" ? 1 : 0];
  let to = P.to; if (P.hub) to = here.get("get") || ""; else if (P.lost) { const p = location.pathname, r = p.startsWith(OLD.pathname) ? p.slice(OLD.pathname.length) : ""; to = (/^[\w/-]+\.html$/.test(r) ? r : "learnable-overview.html") + location.search + location.hash; } else to += location.search + location.hash;
  const go = () => location.replace(NEW.href + to), ready = f => document.readyState === "loading" ? addEventListener("DOMContentLoaded", f) : f();
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  /* everything of the maps in this browser, without what changes by itself */
  const stores = new Set(LEARN_CATALOG.maps.map(m => m.store)), own = () => Object.keys(localStorage).filter(k => (k.startsWith("learn.") || stores.has(k.split(".")[0])) && !/^learn\.(sync|base|sent|left|pair|moved)$/.test(k)).sort();
  const sum = () => { let h = 5381; for (const k of own()) for (const c of k + "\0" + localStorage.getItem(k) + "\0") h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h; };
  let was, some; try { was = load("learn.moved"); some = own().length || localStorage.getItem("learn.sync"); } catch { return go(); } // no storage, nothing to hand over
  const mark = k => { try { localStorage.setItem("learn.moved", JSON.stringify({at:Date.now(), sum:sum(), k})); } catch {} };
  function say(text, label, f) { ready(() => { $("#say").textContent = text; const b = $("#do"); b.hidden = !label; if (label) { b.textContent = label; b.onclick = f; } }); }

  async function pack(s) { // the first letter: 1 = packed
    let u = new TextEncoder().encode(s), zip = 0; if (window.CompressionStream) { u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); zip = 1; }
    let b = ""; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768)); return zip + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  async function hand() {
    say(t("wait")); withSync(); const key = Sync.me()?.k, first = key && was?.k !== key; let synced = false;
    /* connected devices: first everything into the shared progress, then only its key goes over. No connection, or the key has been handed over before: a copy comes along, the new site takes the better value of both */
    if (first) { await Promise.race([Sync.run(), new Promise(r => setTimeout(r, 15000))]); synced = !Sync.problem && !Sync.busy && !!Sync.me(); }
    const m = Sync.me(), f = JSON.parse(Sync.file()); if (synced) delete f.progress; f.set = Sync.settings(); if (m) f.key = {k:m.k, id:m.id, kept:m.kept ? 1 : 0};
    const text = JSON.stringify(f), p = await pack(text); if (p.length <= LIMIT) { mark(m?.k); return location.replace(`${NEW.href}move.html#p=${p}&to=${encodeURIComponent(to)}`); }
    say("", t("take"), () => { // too much for an address. A window has to be opened by a click
      const w = window.open(NEW.href + "move.html?window"); if (!w) return say(t("filet"), t("file"), () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([Sync.file()], {type:"application/json"})); a.download = "learnable-maps.json"; a.click(); });
      const hear = e => { if (e.source !== w || e.origin !== NEW.origin) return; if (e.data?.t === "ready") w.postMessage({t:"progress", f:text, to}, NEW.origin); if (e.data?.t === "done") { removeEventListener("message", hear); mark(m?.k); go(); } }; addEventListener("message", hear);
    });
  }
  const start = () => hand().catch(() => say("", t("take"), () => location.reload()));

  if (P.lang === "de" && (P.hub || P.lost)) ready(() => { $("h1").textContent = "Die Lernkarten sind umgezogen"; $("p a").textContent = `Zur neuen Adresse: ${NEW.host}`; }); // the other pages have a German one of their own
  if (P.hub) { // moved.html. ?get=<page>: the new site asks for the progress
    if (here.has("get")) return some ? start() : location.replace(`${NEW.href}move.html#none&to=${encodeURIComponent(to)}`);
    return some && say(was ? t("done") : "", was ? t("again") : t("take"), start);
  }
  if (!some || was && was.sum === sum()) { if (was) say(t("done"), t("again"), () => location.assign(`${OLD.href}moved.html?get=${encodeURIComponent(to)}`)); return go(); }
  start();
})();
