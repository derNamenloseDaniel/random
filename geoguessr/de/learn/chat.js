/* made by learn/tools/translate.js from learn/chat.js and learn/tools/de/, do not edit */
/* Messages between friends: the window. friends.js loads this file as soon as somebody opens it. How many are unread, the button and the notice are over there.
   What was written stays in the memory of the page only, the store keeps the last hundred per friend for 30 days (sync/README.md, "Messages"). Everything is written as text, never as HTML.
   On a phone the window is as large as the screen. On a computer it is small, at the lower right: during a quiz it lies on the side panel, so the map stays free. */
"use strict";
window.Chat = K => {
  const {act, esc, face, dot, at, nameOf, pal, icon, num} = K, talks = {}, asks = {}, seats = {}, drafts = {}; let late = [], e = null, no = "", menu = false, asked = "", note = "", noteT = 0; // no: with whom, empty: the list
  const BACK = "M15 5l-7 7 7 7", SEND = "M4 12l16-7-6 15-3-6.500z", MORE = "M5 12h.01M12 12h.01M19 12h.01", lang = document.documentElement.lang, small = () => matchMedia("(max-width:700px),(max-height:480px)").matches, q = s => e?.querySelector(s);
  const time = t => new Date(t).toLocaleTimeString(lang, {hour:"2-digit", minute:"2-digit"}), dayOf = t => { const d = new Date(t), n = new Date(), k = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return k === 0 ? "Heute" : k === 1 ? "Gestern" : d.toLocaleDateString(lang, {weekday:"short", day:"numeric", month:"short"}); };
  const put = (s, h) => { const x = q(s); if (x && x.was !== h) x.innerHTML = x.was = h; };

  /* ---- the field to write in, with the emojis of emoji.js. One function, so that another one can take its place: it gets the box, the text so far, and what to call with a finished text (gives back true if the field may be emptied) and with every change ---- */
  function field(box, start, send, change) {
    box.innerHTML = `<form><input type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Nachricht schreiben" aria-label="Nachricht"><button class="btn main" aria-label="Senden" title="Senden">${icon(SEND)}</button></form>`; const f = box.firstChild, i = f.firstChild; i.value = start; i.addEventListener("input", () => change(i.value)); Live.emojis().then(() => i.isConnected && Emoji.attach(i, () => 800, 200), () => {});
    f.onsubmit = v => { v.preventDefault(); i.focus(); const t = (window.Emoji ? Emoji.put(i.value) : i.value).trim(); if (t && send(t)) { i.value = ""; change(""); } }; return {focus:() => i.focus({preventScroll:true})};
  }

  /* ---- the window ---- */
  function open(to = "") {
    if (to && !pal(to)) to = ""; if (e && (no === to || !e.isConnected)) { if (e.isConnected) return q("input[type=text]")?.focus(); close(); } const full = small() || !!document.querySelector("dialog[open]:not(.fchat)"); if (e && e.matches("dialog") !== full) close();
    if (!e) {
      const w = e = document.createElement(full ? "dialog" : "div"), from = document.activeElement; w.from = from; w.className = "fchat"; w.setAttribute("role", "dialog"); document.body.append(w); w.onclick = v => { if (full && !small() && clickedBeside(w, v)) return close(); const b = v.target.closest("[data-c]"); if (b) press(b); };
      w.onkeydown = v => { v.stopPropagation(); if (v.key === "Escape") { v.preventDefault(); if (menu) { menu = false; head(); q("[data-c=menu]")?.focus(); } else close(); } }; if (full) { w.oncancel = v => { v.preventDefault(); close(); }; w.showModal(); } w.inside = inside(); size();
    }
    no = to; menu = false; e.setAttribute("aria-label", no ? nameOf(pal(no)) : "Nachrichten"); e.dataset.no = no; if (no) talk(); else list();
  }
  const inside = () => document.body.matches(".quiz,.teach"); function turn() { if (e && inside() && !e.inside) close(true); else if (e) { e.inside = inside(); size(); } } // a quiz or a lesson begins: the window leaves. Opened in a quiz: it stays
  function close(still) { const w = e; if (!w) return; e = null; clearInterval(seatT); no = ""; w.close?.(); w.remove(); if (!still) w.from?.focus?.({preventScroll:true}); K.paint(); } // still: a quiz begins, the focus stays there
  const size = () => { const v = window.visualViewport; if (e) { const p = document.body.matches(".quiz") && !small() && document.querySelector("#panel")?.getBoundingClientRect(), h = p && document.querySelector("#hud").getBoundingClientRect(); /* in a quiz: on the side panel, below the question if there is room */ e.classList.toggle("side", !!p?.width); if (p?.width) { e.style.setProperty("--pw", `${Math.round(p.width)}px`); e.style.setProperty("--ph", `${Math.round(Math.max(260, Math.min(460, innerHeight - h.bottom - 8)))}px`); } e.style.setProperty("--vh", `${Math.round(v?.height || innerHeight)}px`); e.style.setProperty("--vt", `${Math.round(v?.offsetTop || 0)}px`); } }; for (const t of ["resize", "scroll"]) visualViewport?.addEventListener(t, () => { size(); if (t === "resize") bottom(); }); // the keyboard of a phone takes its part of the screen
  const bar = t => `<header>${t}<button type="button" class="x" data-c="close" aria-label="Schließen">×</button></header>`;
  const ok = () => K.friends().sort((a, b) => !!K.unread(b.no) - !!K.unread(a.no) || !!b.on - !!a.on || nameOf(a).localeCompare(nameOf(b))), rows = () => ok().map(p => `<li><button type="button" class="frow" data-c="to" data-no="${p.no}"><span class="fface">${face(p.card)}${dot(p)}</span><span class="what">${K.named(p)}<small>${K.said(p.no) || at(p)}</small></span>${K.badge(p.no)}</button></li>`).join("");
  function list() { e.innerHTML = `${bar("<h2>Nachrichten</h2>")}<ul class="fwith"></ul><div class="fmay"></div>`; paint(); q(".frow")?.focus({preventScroll:true}); }
  function head() {
    const p = pal(no), quiet = K.muted(no); put(".fctop", `<button type="button" class="xb" data-c="list" aria-label="Alle Freunde" title="Alle Freunde">${icon(BACK)}</button><span class="fface">${face(p.card)}${dot(p)}</span><span class="what">${K.named(p)}<small>${at(p)}${quiet ? " · Stumm" : ""}</small></span><button type="button" class="xb" data-c="menu" aria-expanded="${menu}" aria-label="Mehr" title="Mehr">${icon(MORE)}</button><button type="button" class="x" data-c="close" aria-label="Schließen">×</button>`);
    q(".fcmenu").hidden = !menu; put(".fcmenu", `<button type="button" class="btn" data-c="mute" aria-pressed="${quiet}">${quiet ? "Stumm aus" : "Stumm"}</button><button type="button" class="btn" data-c="clear">Unterhaltung löschen</button><button type="button" class="btn" data-c="block">Blockieren</button>`);
  }
  function talk() {
    e.innerHTML = `<header class="fctop"></header><div class="fcmenu" hidden></div><div class="fclog" role="log" tabindex="0" aria-label="Nachrichten"></div><p class="fcnote" role="status"></p><div class="fcfield"></div>`; paint(); bottom(); const to = no;
    if (K.off()) q(".fcfield").innerHTML = `<p class="small">Du hast Nachrichten ausgeschaltet.</p><button type="button" class="btn" data-c="on">Einschalten</button>`; else field(q(".fcfield"), drafts[no] || "", v => send(to, v), v => drafts[to] = v)[small() ? "off" : "focus"]?.(); again();
  }
  async function again() { // ask the store: when it is opened, and after a break of the connection
    if (!e || !no) return; const to = no, w = e; asked = to; late = []; const r = await act("talk", {no:to}); if (asked === to) asked = ""; if (!r.l) { if (e === w && no === to && !talks[to]) say(K.why(r)); return; }
    const mine = [...(talks[to] || []).filter(m => m.wait || m.bad), ...late].filter((m, i, l) => !r.l.some(x => x.i === m.i) && l.indexOf(m) === i); talks[to] = [...r.l, ...mine]; asks[to] = r.p || []; K.seen(to); free(); if (e === w && no === to) { log(); bottom(); }
  }
  const worded = v => { const h = esc(v); if (!/\p{Regional_Indicator}{2}/u.test(v)) return h; if (window.Emoji) return Emoji.show(h); Live.emojis().then(() => { if (e && no) log(); }, () => {}); return h; }; // flags are pictures: Windows has only letters for them
  const text = m => `<p class="fm${m.o ? " own" : ""}${m.wait ? " wait" : ""}${m.bad ? " bad" : ""}">${m.o && !m.wait ? `<button type="button" class="fmx" data-c="del" data-i="${m.i}" aria-label="Nachricht löschen" title="Nachricht löschen">×</button>` : ""}<span><span${Live.big(m.v)}>${worded(m.v)}</span><small>${m.bad ? `<button type="button" class="link" data-c="retry" data-i="${m.i}">Nicht gesendet. Nochmal versuchen</button>` : time(m.at)}</small></span></p>`;
  /* an invitation to a party: one quiet line at its time, on both sides (asks: who with, the list of the store). Join as long as there is room, also after "Not now". Whether there is room is asked while the conversation is in sight; the store keeps what is over, so it is asked only once more */
  let seatT = 0; const mineOf = c => !!c && window.Live?.code === c;
  function free() {
    clearInterval(seatT); if (!e || !no) return; seatT = setInterval(free, 20000); if (document.hidden) return; const to = no;
    for (const x of asks[to] || []) { const c = x.code; if (!c || x.s === "yes" || x.o && x.s === "no" || mineOf(c) || Date.now() - (seats[c]?.at || 0) < 15000) continue; look(to, x); }
  }
  async function look(to, x) { // "" could not be asked, "ok" there is room, "gone", "full", "shut"
    const c = x.code, was = seats[c]?.s || ""; seats[c] = {s:was, at:Date.now()}; let s = ""; try { const r = await K.look(c); s = r.error === "gone" ? "gone" : r.error === "locked" || r.error === "kicked" ? "shut" : r.watch || r.error === "busy" ? "full" : r.quiz ? "ok" : was; } catch { s = was; }
    seats[c] = {s, at:Date.now()}; if (s === "gone") act("over", {no:to, i:x.i}); if (s !== was && e && no === to) { const l = low(); log(); if (l) bottom(); } return s;
  }
  function invited(m) { asks[m.no] = m.p; if (e && no === m.no) { const l = low(); log(); if (l) bottom(); free(); } }
  function line(x) {
    const n = esc(nameOf(pal(no) || {})), s = x.code ? seats[x.code]?.s || "" : "gone", END = {gone:"Die Party ist vorbei", full:"Die Party ist voll", shut:"Die Party ist gesperrt"};
    const say = x.s === "yes" || !x.o && mineOf(x.code) ? "Dabei" : x.o && x.s === "no" ? "Kann gerade nicht" : END[s] || (x.o ? x.s === "later" ? "Nach der Runde" : "Noch keine Antwort" : "");
    return `<div class="fi"><span>${x.o ? `Du hast ${n} zu einer Party eingeladen` : `${n} lädt dich zu einer Party ein`}<small title="${K.quizOf(x.q)}">${time(x.at)} · ${K.quizOf(x.q)}</small></span>${say ? `<em>${say}</em>` : s === "ok" ? `<button type="button" class="btn" data-c="join" data-i="${x.i}">Beitreten</button>` : ""}</div>`;
  }
  function log() { let day = ""; const l = talks[no], p = [...asks[no] || []], under = at => { const d = dayOf(at), h = d === day ? "" : `<p class="fcday">${d}</p>`; day = d; return h; }, lines = t => { let h = ""; while (p.length && p[0].at <= t) { const x = p.shift(); h += under(x.at) + line(x); } return h; }; put(".fclog", !l ? "" : !l.length && !p.length ? `<p class="fcno">Noch keine Nachrichten. Sie werden nach 30 Tagen gelöscht.</p>` : l.map(m => lines(m.at) + under(m.at) + text(m)).join("") + lines(Infinity)); }
  const bottom = () => { const l = q(".fclog"); if (l) l.scrollTop = 1e7; }, low = () => { const l = q(".fclog"); return !l || l.scrollHeight - l.scrollTop - l.clientHeight < 60; };
  function say(t) { note = t; clearTimeout(noteT); if (t) noteT = setTimeout(() => say(""), 7000); const x = q(".fcnote"); if (x) x.textContent = t; }

  /* ---- writing ---- */
  function send(to, v) { const l = talks[to] ||= []; if (l.some(m => m.wait)) return false; const m = {i:Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join(""), v, at:Date.now(), o:1, wait:1}; l.push(m); say(""); log(); bottom(); give(to, m); return true; } // one after the other, so the order stays
  async function give(to, m) {
    const r = await act("write", {no:to, i:m.i, v:m.v}); delete m.wait; if (r.m) { delete m.bad; Object.assign(m, r.m); } else { m.bad = 1; if (no === to) say(r.error === "shut" ? `${nameOf(pal(to) || {})} möchte gerade keine Nachrichten.` : r.error === "many" ? "Das war viel auf einmal. Bitte warte eine Minute." : r.error === "day" ? "Für heute reicht es. Bitte schreib morgen weiter." : K.why(r)); } if (no === to) { log(); if (low()) bottom(); }
  }
  /* something has happened in the store. True: I see it, so it is read */
  function got(m) {
    if (m.m && asked === m.no) late.push(m.m); const l = talks[m.no], old = m.m && l?.find(x => x.i === m.m.i && !!x.o === !!m.m.o); if (l && m.m) { if (old) { delete old.wait; delete old.bad; Object.assign(old, m.m); } else l.push(m.m); } if (m.x === "all") asks[m.no] = []; if (l && m.x) { if (m.x === "all") talks[m.no] = []; else if (m.x === "old") delete talks[m.no]; else talks[m.no] = l.filter(x => x.i !== m.x); }
    const here = !!e && no === m.no; if (here) { const l = low(); if (m.x === "old") again(); log(); if (l || m.m?.o) bottom(); } return here && !document.hidden;
  }
  async function press(b) {
    const c = b.dataset.c, to = no, p = pal(no), i = b.dataset.i; if (c === "close") return close(); if (c === "to") return open(b.dataset.no); if (c === "list") return open();
    if (c === "join") { const x = asks[to]?.find(x => x.i === i); if (!x?.code) return; b.disabled = true; const s = await look(to, x); if (s !== "ok") { if (b.isConnected) b.disabled = false; return; } await act("reply", {id:i, s:"yes"}); close(true); return K.join(x); } // the last seat may be taken since
    if (c === "menu") { menu = !menu; head(); q("[data-c=menu]").focus(); return; } if (c === "on") { await act("mail", {v:true}); if (no === to && e) talk(); return; }
    if (c === "retry") { const m = talks[to]?.find(m => m.i === i); if (m && !talks[to].some(m => m.wait)) { delete m.bad; m.wait = 1; m.at = Date.now(); say(""); log(); give(to, m); } return; }
    if (c === "del") { const m = talks[to]?.find(m => m.i === i && m.o); if (!m) return; if (m.bad) { talks[to] = talks[to].filter(x => x !== m); return log(); } if (!confirm("Diese Nachricht für euch beide löschen?")) return; const r = await act("unwrite", {no:to, i}); if (r.error) return say(K.why(r)); got({no:to, x:i}); return q("input[type=text]")?.focus(); }
    if (c === "mute") { menu = false; await act("mute", {no:to, v:!K.muted(to)}); if (e && no === to) { head(); q("[data-c=menu]").focus(); } return; }
    if (c === "clear") { if (!confirm(`Unterhaltung mit ${nameOf(p)} löschen? Nur bei dir, ${nameOf(p)} behält sie.`)) return; menu = false; const r = await act("clear", {no:to}); if (r.error) return say(K.why(r)); got({no:to, x:"all"}); return e && head(); }
    if (c === "block") K.block(to);
  }
  function paint() { // the friends have changed
    if (!e) return; if (!e.isConnected) { e = null; no = ""; return; } if (no && !pal(no)) { delete talks[no]; delete asks[no]; delete drafts[no]; return open(); } if (!no) { const f = document.activeElement?.closest?.(".fchat .frow")?.dataset.no; put(".fwith", rows() || `<li class="fcno">Noch keine Freunde.</li>`); put(".fmay", K.may()); if (f) q(`.frow[data-no="${f}"]`)?.focus({preventScroll:true}); } else { head(); log(); }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && e && no) { K.seen(no); free(); } });
  return {open, close, turn, got, invited, paint, again, get with() { return e?.isConnected ? no : ""; }, get shown() { return !!e?.isConnected; }};
};
