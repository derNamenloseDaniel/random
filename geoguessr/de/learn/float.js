/* made by learn/tools/translate.js from learn/float.js and learn/tools/de/, do not edit */
/* Floating texts: something short that has just happened rises from the place it belongs to and fades.
   Float.say(where, text, kind, {mute})   where: an element or a selector, kind: good | no | info | points, mute: something else already reads it aloud (a log). False if there is no such place on the page.
   Texts that would lie on each other wait for their turn. They keep away from questions, answers, the clock and buttons as far as there is room, and wait while the page is hidden. float.css has the looks. */
"use strict";
window.Float = (() => {
  const KINDS = ["good", "no", "info", "points"], KEEP = "#num,#picks,#nums,#write,#clock,#score,button,input,select,a[href]", RISE = 30, LIFE = 2100, SHORT = 1200; // SHORT: others are waiting
  let line = [], up = [], timer = 0;
  const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b, area = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)), of = e => { const r = e.getBoundingClientRect(); return {l:r.left, t:r.top, r:r.right, b:r.bottom}; };
  const find = w => { const e = typeof w === "string" ? document.querySelector(w) : w; return e?.isConnected && e.getClientRects().length ? e : null; }, home = e => e.closest("dialog[open],:popover-open") || document.body; // in the same top layer
  function aloud(host, text) { let p = host.querySelector(":scope>.floatsay"); if (!p) { p = document.createElement("p"); p.className = "floatsay"; p.setAttribute("role", "status"); host.append(p); } p.textContent = ""; setTimeout(() => { p.textContent = text; }, 60); }
  function show(o) { // false: not yet
    const at = find(o.where); if (!at) return true; const host = home(at), W = document.documentElement.clientWidth, H = innerHeight, a = of(at), e = document.createElement("div"); e.className = "float " + o.kind; e.textContent = o.text; e.setAttribute("aria-hidden", "true"); e.style.visibility = "hidden"; host.append(e);
    const w = e.offsetWidth, h = e.offsetHeight, x = (a.l + a.r) / 2, y = (a.t + a.b) / 2, keep = [...host.querySelectorAll(KEEP)].filter(b => b.getClientRects().length && !b.closest(".float")).map(of), spot = (l, t) => { l = Math.min(Math.max(8, l), Math.max(8, W - w - 8)); t = Math.min(Math.max(RISE + 6, t), Math.max(RISE + 6, H - h - 8)); return {l, t:t - RISE, r:l + w, b:t + h, y:t}; }; // with the way it rises
    const over = spot(x - w / 2, a.t - h - 2), on = spot(x - w / 2, y - h / 2), best = [...(a.b - a.t > h + 6 ? [on, over] : [over, on]), spot(a.l + 6, a.t - h / 2), spot(a.r - w - 6, a.t - h / 2), spot(x - w / 2, a.b + RISE), spot(x - w / 2, a.t - h - 44), spot(a.l - w - 8, a.b - h), spot(a.r + 8, a.b - h), spot(x - w / 2, a.t - h - 88)].map((s, i) => ({s, n:keep.reduce((n, k) => n + area(s, k), 0) + i})).sort((p, q) => p.n - q.n)[0].s;
    if (up.some(u => hit(u, best))) { e.remove(); return false; }
    e.style.left = best.l + "px"; e.style.top = best.y + "px"; const r = e.getBoundingClientRect(); if (Math.abs(r.left - best.l) > 1 || Math.abs(r.top - best.y) > 1) { e.style.left = 2 * best.l - r.left + "px"; e.style.top = 2 * best.y - r.top + "px"; } // in a window that is still moving in
    const life = line.length > 1 ? SHORT : LIFE; e.style.setProperty("--life", life + "ms"); e.style.visibility = ""; e.classList.add("go"); up.push(best); setTimeout(() => { e.remove(); up = up.filter(u => u !== best); next(); }, life); if (!o.mute) aloud(host, o.text); return true;
  }
  function next() { clearTimeout(timer); if (document.hidden) return; line = line.filter(o => !show(o)); if (line.length && !up.length) timer = setTimeout(next, 200); }
  document.addEventListener("visibilitychange", next);
  return { say(where, text, kind = "info", {mute} = {}) { if (!text || !find(where)) return false; line.push({where, text:String(text), kind:KINDS.includes(kind) ? kind : "info", mute}); line = line.slice(-12); next(); return true; } };
})();
