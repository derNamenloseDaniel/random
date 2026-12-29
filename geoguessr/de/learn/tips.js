/* made by learn/tools/translate.js from learn/tips.js and learn/tools/de/, do not edit */
/* Tooltips: what an element says in its title attribute is shown in a small bubble on free space, never on text or buttons. Only those of the header always hang right below their button. Loaded in the head of every page.
   Nothing to do for new elements: write title="..." as usual. A key at the end, like "Close (Esc)", is drawn as a key. No tooltips on touch, the same as in the browser. */
"use strict";
(() => {
  if (!HTMLElement.prototype.showPopover) { window.LEARN_TIP = {show() {}, hide() {}}; return; } // Safari before 17: the tooltips of the browser stay
  const SLOW = 450, FAST = 60, GAP = 9; // ms until the first one, until the next one right after it; px to the element
  let el = null, text = "", tip = null, wait = 0, gone = -1e9, still = null, from = "";
  const has = e => e.target instanceof Element ? e.target.closest("[title]") : null;
  const LIVE = "a,button,input,select,label,summary,img,video";
  const cost = (x, y) => { // what a bubble would cover at this point: 0 = nothing, 1 = text or something to click
    const e = document.elementFromPoint(x, y); if (!e) return 1; if (el?.contains(e)) return 2; const m = e.closest("svg"); if (m && !m.closest(LIVE)) return e.closest("text,.pin") ? .3 : 0;
    if (e.closest(LIVE + ",header")) return 1; return [...e.childNodes].some(n => { if (n.nodeType !== 3 || !n.data.trim()) return false; const l = document.createRange(); l.selectNodeContents(n); return [...l.getClientRects()].some(b => x > b.left - 4 && x < b.right + 4 && y > b.top - 1 && y < b.bottom + 1); }) ? 1 : 0; // only the letters, a heading has free space behind them
  };
  function place(r = el.getBoundingClientRect()) {
    const w = tip.offsetWidth, h = tip.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight, cx = r.left + r.width / 2 - w / 2, cy = r.top + r.height / 2 - h / 2;
    const bar = el?.closest("body>header")?.getBoundingClientRect(); if (bar && r.bottom <= bar.bottom + 2) { tip.style.left = Math.max(6, Math.min(W - 6 - w, cx)) + "px"; tip.style.top = r.bottom + GAP + "px"; return true; } // a button of the header: right below it, even over the title of the panel. Anywhere else nobody sees what it belongs to
    const side = (el || document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2))?.closest("aside,#panel,#teach,dialog")?.getBoundingClientRect(), to = (v, max) => Math.max(6, Math.min(max - 6, v));
    const at = [[cx, r.top - h - GAP], [cx, r.bottom + GAP], [r.left - w - GAP, cy], [r.right + GAP, cy], ...side ? [[side.left - w - GAP, cy], [side.left - w - GAP, cy - 44], [side.left - w - 48, cy], [side.right + GAP, cy], [cx, side.top - h - GAP], [cx, side.bottom + GAP]] : []];
    const m = document.querySelector("#stage,#atlas")?.getBoundingClientRect(); if (m?.width) { const right = Math.min(m.right, side && side.left > m.left ? side.left : m.right), y = Math.max(m.top + GAP, Math.min(m.bottom - h - GAP, cy)); at.push([Math.max(m.left + GAP, Math.min(right - w - GAP, cx)), y]); if (right === m.right) at.push([m.right + GAP, y]); } // beside the element, else beside the panel it is in, else at the edge of the map
    let best = null; const top = el?.closest("header") ? null : document.querySelector("header")?.getBoundingClientRect(); // a dimmed header is not free space either
    for (const [a, b] of at) {
      const x = to(a, W - w), y = to(b, H - h); if (x < r.right && x + w > r.left && y < r.bottom && y + h > r.top) continue;
      let c = Math.hypot(x + w / 2 - r.left - r.width / 2, y + h / 2 - r.top - r.height / 2) / 900; if (top && y < top.bottom && y + h > top.top && x < top.right && x + w > top.left) c += 9; if (Math.max(r.top - y - h, y - r.bottom) > 70) c += 40; /* free, but too far above or below: nobody sees what it belongs to */ const nx = Math.ceil(w / 14), ny = Math.ceil(h / 9); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) c += cost(x + w * i / nx, y + h * j / ny) / 2;
      if (!best || c < best[0]) best = [c, x, y];
    }
    if (best) { tip.style.left = best[1] + "px"; tip.style.top = best[2] + "px"; } return !!best;
  }
  const make = () => { if (!tip) { tip = document.createElement("div"); tip.id = "bubble"; tip.setAttribute("role", "tooltip"); tip.popover = "manual"; document.body.append(tip); } };
  const open = r => { if (tip.matches(":popover-open")) tip.hidePopover(); tip.style.visibility = "hidden"; tip.showPopover(); /* above an open dialog, too */ if (place(r)) tip.style.visibility = ""; else hide(); };
  function show() {
    if (!el?.isConnected) return hide(); make(); tip.className = "";
    const key = / \(([A-Z0-9]|Esc)\)$/.exec(text); tip.textContent = key ? text.slice(0, key.index) : text; if (key) { const k = document.createElement("kbd"); k.textContent = key[1]; tip.append(" ", k); }
    open();
  }
  const hide = () => { clearTimeout(wait); if (tip?.matches(":popover-open")) { tip.hidePopover(); gone = performance.now(); } };
  window.LEARN_TIP = {hide, show(r, html, kind = "") { leave(); make(); tip.className = kind; tip.innerHTML = html; open(r); }}; // a bubble with more than a title, r: what it belongs to, see city-tips.js
  const kept = new MutationObserver(() => take()); // a new title while the mouse is on it
  function take() { const t = el?.getAttribute("title"); if (!t) return; text = t; el.removeAttribute("title"); kept.takeRecords(); if (tip?.matches(":popover-open")) show(); }
  function leave() { if (!el) return; hide(); kept.disconnect(); if (!el.hasAttribute("title")) el.setAttribute("title", text); el = null; }
  function enter(e, how) {
    if (e === el) return; leave(); if (!e) return; el = e; from = how; take(); kept.observe(el, {attributes:true, attributeFilter:["title"]}); if (!text || el.innerText?.trim() === text) return; // it says so already
    wait = setTimeout(show, performance.now() - gone < 300 ? FAST : SLOW);
  }
  addEventListener("pointerover", e => {
    if (e.pointerType === "touch") return; if (el && !el.isConnected) { hide(); el = null; } if (el?.contains(e.target)) return; const t = has(e); // the title is taken off while the mouse is on it, so that the browser shows none
    enter(t, "mouse"); if (still && Math.hypot(e.clientX - still[0], e.clientY - still[1]) < 8) clearTimeout(wait); else still = null; // after a click there is something new below the mouse: no tooltip for that
  }, true);
  document.addEventListener("pointerleave", leave);
  addEventListener("pointerdown", e => { still = [e.clientX, e.clientY]; hide(); }, true); addEventListener("wheel", hide, {capture:true, passive:true}); addEventListener("scroll", hide, true); addEventListener("blur", hide);
  addEventListener("keydown", hide, true);
  addEventListener("focusin", e => { if (e.target.matches?.("[title]:focus-visible")) enter(e.target, "keys"); }); addEventListener("focusout", () => { if (from === "keys") leave(); });
})();
