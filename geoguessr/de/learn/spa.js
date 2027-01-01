/* made by learn/tools/translate.js from learn/spa.js and learn/tools/de/, do not edit */
/* Going from page to page without leaving: the page that was opened first stays as a shell and shows the next one in a frame over itself, so the sound goes on (sound.js). Why it is done this way: SPA.md
   First script of every page. A page is one of two things: the first one (it becomes the shell with the first click on a link) or one in the frame (HOST is the window of the shell).
     SPA.host      the window of the shell, null for the first page and whenever this is off
     SPA.own       setTimeout, fetch, addEventListener ... of the browser. What is started with them goes on when the page is stopped: for the shell itself and for the sound
   Whatever goes wrong here ends in an ordinary page load. Off with file://, in a frame of somebody else and in a browser that is driven by a test, unless window.LEARN_SPA is true */
"use strict";
window.SPA = (() => {
  const FRAME = true; // the switch: false = every page loads the ordinary way, everywhere. How: SPA.md, "Switching it off"
  const own = {setTimeout, setInterval, clearInterval, requestAnimationFrame, fetch, addEventListener}, off = {host:null, own}; for (const k in own) own[k] = own[k].bind(window);
  if (!FRAME || !/^https?:$/.test(location.protocol) || !(window.LEARN_SPA ?? !navigator.webdriver) || !window.AbortSignal || !("reason" in AbortSignal.prototype)) return off; /* before Safari 15.4 a listener cannot be stopped */
  let host = null; if (window.parent !== window) { try { host = parent.SPA?.hello?.(window) ? parent : null; } catch {} if (!host) return off; }

  /* ================ this page can be stopped as if it had been left: no timer, listener, observer, answer from the network or socket of it goes on ================ */
  let dead = false; const stopped = new AbortController(), socks = new Set(), never = new Promise(() => {}), alive = f => typeof f === "function" ? function (...a) { if (!dead) return f.apply(this, a); } : f;
  window.setTimeout = (f, ...a) => own.setTimeout(alive(f), ...a); window.setInterval = (f, ...a) => { const id = own.setInterval((...b) => { if (dead) own.clearInterval(id); else f(...b); }, ...a); return id; }; window.requestAnimationFrame = f => own.requestAnimationFrame(alive(f));
  window.fetch = (...a) => dead ? never : own.fetch(...a).then(r => dead ? never : r, e => dead ? never : Promise.reject(e));
  for (const t of [window, document]) { const add = t.addEventListener; t.addEventListener = (type, f, o) => { const more = typeof o === "object" && o || {capture:!!o}; add.call(t, type, f, {...more, signal:more.signal ? AbortSignal.any([more.signal, stopped.signal]) : stopped.signal}); }; }
  for (const k in {MutationObserver, ResizeObserver, IntersectionObserver}) window[k] = class extends window[k] { constructor(f, ...a) { super(alive(f), ...a); } };
  if (window.WebSocket) window.WebSocket = class extends window.WebSocket { constructor(...a) { if (dead) return {readyState:3, send() {}, close() {}, addEventListener() {}}; super(...a); socks.add(this); this.addEventListener("close", () => socks.delete(this)); } };
  const leaves = () => { const e = new Event("beforeunload", {cancelable:true}); window.dispatchEvent(e); return !e.defaultPrevented || confirm("Diese Seite verlassen? Die Runde läuft noch."); }; // the browser asks this only when the whole tab goes on
  function halt() { if (dead) return; dead = true; stopped.abort("left"); /* with a reason: else it is an error, whose stack keeps the pages of both windows in memory */ for (const s of socks) { s.onopen = s.onmessage = s.onerror = s.onclose = null; try { s.close(); } catch {} } socks.clear(); }

  /* ================ where a click or a script wants to go ================ */
  const history = window.history, write = history.replaceState.bind(history), push = history.pushState.bind(history), BASE = new URL(document.currentScript.src).pathname.replace(/(\/\w\w)?\/learn\/[^/]*$/, "/"), bare = u => u.origin + u.pathname + u.search;
  const ALONE = /\/(index|moved?|imprint|privacy|sources|vietnam-provinces)\.html$|\/go\/[^/]*$/; // pages without this script. move.html hands over the progress and go/ leads on, they must not even begin in a frame
  const HAND = /^#(p|join|key|friend|duel)=/; // something is handed over in the address: always a whole page
  const inside = u => !ALONE.test(u.pathname) && !HAND.test(u.hash) && u.origin === location.origin && u.pathname.startsWith(BASE) && /(\.html|\/)$/.test(u.pathname) && !u.pathname.startsWith(BASE + "learn/"), here = () => new URL(location.href), jump = u => u.hash && bare(u) === bare(here());
  const shell = () => host ? host.SPA : api; let leaving = false; // leaving: the browser does it now
  own.addEventListener("click", e => { // last of all, the page may have done something else with this click
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const a = e.target.closest?.("a[href]"), t = a?.getAttribute("target"); if (!a || t && t !== "_self" || a.hasAttribute("download")) return;
    let u; try { u = new URL(a.getAttribute("href"), document.baseURI); } catch { return; } if (!/^https?:$/.test(u.protocol) || !host && (!inside(u) || jump(u) || document.readyState === "loading")) return; if (shell().go(u.href, bare(u) === bare(here()) && !jump(u) ? "replace" : "push", window)) e.preventDefault();
  });
  window.navigation?.addEventListener("navigate", e => { // location.assign(), location.reload() and the like in a script
    if (leaving || e.navigationType === "traverse" || !e.cancelable || e.downloadRequest != null || e.formData) return; const u = new URL(e.destination.url), type = e.navigationType; if (!/^https?:$/.test(u.protocol)) return;
    if (e.destination.sameDocument) { if (!dead && host && e.hashChange && type === "push" && shell().go(u.href, "push", window)) e.preventDefault(); return; }
    if (dead) return e.preventDefault(); if (host ? !shell().shows(window) : document.readyState !== "complete" || !inside(u)) return; /* a page that is just loading may lead to another one, such as the other language */ if (shell().go(u.href, type === "push" ? "push" : "replace", window)) e.preventDefault();
  });

  if (host) { // the shell hears what changes here
    const tell = () => { try { shell().moved(window); } catch {} }; history.replaceState = history.pushState = (...a) => { write(...a); tell(); }; own.addEventListener("hashchange", tell);
    document.addEventListener("DOMContentLoaded", () => { new MutationObserver(tell).observe(document.head, {childList:true, subtree:true, characterData:true}); if (!shell().built(window)) return; let done = false; const show = () => { if (!done) { done = true; shell().show(window); } }; own.setTimeout(show, 400); addEventListener("load", () => setTimeout(show, 30)); }); // a moment for what the page adds at the end
    document.addEventListener("focusout", () => { for (const ms of [80, 500]) own.setTimeout(() => { if (!dead) shell().settle(window); }, ms); }); // the keyboard goes away
    own.addEventListener("keydown", e => { if (e.key?.toLowerCase() === "p" && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) { e.preventDefault(); print(); } }); // only this page, all of it
    return {host, own, halt, leaves};
  }

  /* ================ the shell. shown: the page one sees, {frame: null for the first page, win}. next: the one that loads. at: which entry of the history is shown, {k: its name, i: how many before it} ================ */
  const IPHONE = CSS.supports("-webkit-touch-callout", "none"); /* Safari on the iPhone colors the strip below its bar like the page and keeps that color when only the frame changes: light pages had a dark strip after the party. It looks again when nothing fixed was there for two pictures, tried out on real iPhones. Until then one sees the color of the new page */
  const KEY = "learn.spa", name = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), entry = () => history.state?.spa, root = document.documentElement;
  let shown = {frame:null, win:window, over:false}, next = null, at = entry() || {k:name(), i:0}, undo = false; const mark = (u, s = history.state) => write({...s, spa:at}, "", u), popping = () => next?.how === "pop"; mark();
  history.replaceState = (s, t, u) => { if (!dead && !popping()) mark(u, s); }; // the first page changes its address: the name of the entry stays
  const heights = v => { try { if (!v) return JSON.parse(sessionStorage.getItem(KEY)) || {}; sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(v).slice(-40)))); } catch {} return {}; };
  const keep = (y = shown.win.scrollY) => { const h = heights(); delete h[at.k]; if (y > 0) h[at.k] = y; heights(h); };
  function scroll(w, y) { // as far down as before. What is below may come a little later
    let n = 0, hand = false; for (const k of ["wheel", "touchstart", "pointerdown", "keydown"]) w.addEventListener(k, () => { hand = true; }, {once:true, capture:true, passive:true});
    const go = () => { if (hand || Math.abs(w.scrollY - y) < 2) return; w.scrollTo({top:y, behavior:"instant"}); if (n++ < 12) own.setTimeout(go, 80); }; go();
  }
  const forget = () => { if (!next) return; clearTimeout(next.timer); next.frame.onload = null; next.frame.remove(); next = null; };
  function leave(n, url = n.url) { // the ordinary way
    if (next === n) { clearTimeout(n.timer); n.frame.onload = null; try { n.frame.contentWindow.SPA?.halt?.(); } catch {} n.frame.remove(); next = null; } leaving = true; own.setTimeout(() => { leaving = false; }, 3000); // a page that was stopped is gone by then, or the browser says why not
    if (n.to) at = n.to; const u = new URL(url, location.href); if (n.how === "pop" || bare(u) === bare(here())) { mark(u.href); location.reload(); } else if (n.how === "push") location.assign(u); else location.replace(u);
  }
  function open(url, how, to = null) {
    if (!shown.over && !(shown.frame ? shown.win.SPA : api).leaves()) { if (how === "pop" && to.i !== at.i) { undo = true; history.go(at.i - to.i); } return; }
    forget(); const f = document.createElement("iframe"), y = how === "replace" && bare(new URL(url)) === bare(here()) ? shown.win.scrollY : 0, n = next = {frame:f, url, how, to, y, said:false};
    f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;height:100dvh;margin:0;padding:0;border:0;z-index:2147483647;opacity:0;pointer-events:none"; f.tabIndex = -1; root.append(f);
    f.onload = () => { if (next !== n) return; try { const w = f.contentWindow; if (w.location.href === "about:blank" || w.SPA?.host) return; } catch {} leave(n); }; n.timer = own.setTimeout(() => leave(n), 15000); f.contentWindow.location.replace(url);
  }
  const api = {host:null, own, leaves,
    shows:w => shown.win === w,
    /* true: it is taken care of */
    go(url, how, w) {
      const u = new URL(url), n = {url, how}; if (w !== shown.win || leaving && how === "replace") return true; /* a reload right after the address: the whole page is on its way */ if (!window.Sound && !shown.frame) return false; if (!inside(u)) { if (!shown.frame) return false; leave(n); return true; }
      if (shown.frame && how === "push" && u.hash && bare(u) === bare(new URL(w.location.href))) { at = {k:at.k, i:at.i + 1}; push({spa:at}, "", url); w.location.replace(url); return true; } // to a place on the same page
      open(u.href, how); return true;
    },
    hello(w) { // the first line of a page in the frame
      if (shown.frame?.contentWindow === w) { w.stop(); leave({url:w.location.href, how:"replace"}); return false; } /* it has gone on by itself, only without the Navigation API */ const n = next; if (n?.frame.contentWindow !== w) return false;
      if (!n.said) { n.said = true; clearTimeout(n.timer); n.timer = own.setTimeout(() => w.SPA?.host ? api.show(w) : leave(n), 8000); if (!shown.over) keep(); shown.over = true; if (shown.frame) shown.win.SPA.halt(); else halt(); } return true;
    },
    built(w) { const n = next; if (n?.frame.contentWindow !== w) return false; if (w.LEARN_VERSION !== window.LEARN_VERSION) { leave(n, /[?&]fresh=/.test(n.url) ? n.url : w.location.href); return false; } return true; }, // another version than the shell
    show(w) {
      const n = next; if (n?.frame.contentWindow !== w) return; try {
        const old = shown, url = w.location.href; if (n.how === "push") { at = {k:name(), i:at.i + 1}; push({spa:at}, "", url); } else { if (n.to) at = n.to; mark(url, null); } clearTimeout(n.timer); n.frame.onload = null; next = null; const now = shown = {frame:n.frame, win:w, over:false, y:0}; w.addEventListener("scroll", () => { now.y = w.scrollY; }, {passive:true});
        const y = n.how === "pop" ? heights()[at.k] : n.y; if (y) scroll(w, y); const g = n.frame.style; g.opacity = g.pointerEvents = ""; n.frame.removeAttribute("tabindex"); if (IPHONE) { g.visibility = "hidden"; const tone = e => w.getComputedStyle(e).backgroundColor, c = tone(w.document.documentElement); root.style.background = /^(transparent|rgba\(0, 0, 0, 0\))$/.test(c) ? tone(w.document.body) : c; }
        if (old.frame) old.frame.remove(); else { document.body.style.display = "none"; document.body.replaceChildren(); root.style.overflow = "hidden"; root.style.visibility = ""; } window.Sound?.room.left(w); api.moved(w); w.focus(); if (IPHONE) own.requestAnimationFrame(() => own.requestAnimationFrame(() => { g.visibility = ""; w.focus(); }));
      } catch { leave(n); }
    },
    /* iPhone: for the keyboard the system pushes the window of the shell up, and no page in the frame can put that back. In the app from the home screen a tap then hits what was there while the keyboard was open (WebKit bug 254861): logo and menu button seem dead. So the shell goes back to the top, and the app measures the frame again */
    settle(w) {
      const f = shown.frame, e = w.document.activeElement; if (!f || w !== shown.win || /^(INPUT|TEXTAREA|SELECT)$/.test(e?.tagName)) return; if (scrollX || scrollY || window.visualViewport?.offsetTop) scrollTo(0, 0);
      if (IPHONE && navigator.standalone) { f.style.height = "calc(100dvh - 1px)"; void f.offsetHeight; f.style.height = "100dvh"; }
    },
    moved(w) { // address, title, icon and language of the page
      if (w !== shown.win || !shown.frame || shown.over || popping()) return; if (w.location.href !== location.href) mark(w.location.href); const d = w.document, i = d.querySelector("link[rel=icon]"), j = document.querySelector("link[rel=icon]");
      if (document.title !== d.title) document.title = d.title; if (shown.frame.title !== d.title) shown.frame.title = d.title; /* said by screen readers */ if (i && j && j.href !== i.href) j.href = i.href; root.lang = d.documentElement.lang;
    }
  };
  own.addEventListener("popstate", () => { // back and forward
    if (undo) { undo = false; return; } const s = entry(); if (!s) { at = {k:at.k, i:at.i + 1}; return mark(); } /* the browser went to a place on the first page */
    if ((s.k !== at.k || shown.over) && !inside(here())) return leave({url:location.href, how:"pop", to:s}); if (s.k !== at.k || shown.over) return open(location.href, "pop", s); at = s; forget(); if (shown.frame && shown.win.location.hash !== location.hash) shown.win.location.replace(location.href);
  });
  own.addEventListener("pageshow", e => { if (!e.persisted) return; leaving = shown.over; if (shown.over) location.reload(); }); // back from another site or from a page of a newer version, and the browser has kept everything. What was stopped must load again: without `leaving` the rule for stopped pages above would forbid just that, and the page would look alive with a menu that never opens
  own.addEventListener("focus", () => { if (shown.frame) shown.win.focus(); }); own.addEventListener("pagehide", () => { if (shown.frame && !shown.over) keep(shown.y); }); /* on phones the page in the frame is already somewhere else at this moment */
  own.addEventListener("beforeprint", () => { if (shown.frame) shown.frame.style.cssText += `;position:absolute;height:${shown.win.document.documentElement.scrollHeight}px`; }); own.addEventListener("afterprint", () => { if (shown.frame) Object.assign(shown.frame.style, {position:"fixed", height:"100dvh"}); }); // printed from the menu of the browser
  { const h = heights(), y = h[at.k]; if (y) { delete h[at.k]; heights(h); own.addEventListener("load", () => { if (!shown.frame) scroll(window, y); }); } } // loaded again while it was in the frame
  return api;
})();
