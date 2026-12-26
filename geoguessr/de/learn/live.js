/* made by learn/tools/translate.js from learn/live.js and learn/tools/de/, do not edit */
/* Live duel on two devices: a lobby, both press Ready, three seconds, then both play the same questions at the same time and see how far the other one is.
   One opens the lobby, the other one comes by QR code, link or by typing the six digits on the start page. The store in the cloud (sync/worker.js, class Match) only passes on what was answered.
   #duel=<code>  on the start page: goes on to the quiz of that lobby. On a quiz: its lobby opens. The round itself is in duel.js, Q.rival has live: true */
"use strict";
window.Live = (() => {
  const API = window.Sync.API, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), root = location.protocol === "file:" ? "https://dernamenlosedaniel.github.io/random/geoguessr/" : new URL(document.documentElement.lang === "en" ? "." : "..", location.href).href;
  const name = v => { try { if (v !== undefined) localStorage.setItem("learn.name", v); return Duel.clean(localStorage.getItem("learn.name")); } catch { return v || ""; } };
  const me = () => { let v = null; try { v = sessionStorage.getItem("learn.me"); if (!v) sessionStorage.setItem("learn.me", v = Sync.random(16)); } catch {} return v || (me.v ||= Sync.random(16)); }; // stays when the page is loaded again
  let ws = null, code = "", st = null, d = null, round = 0, rival = null, mine = [], sent = [], ms = 0, tries = 0, again = 0, beat = 0, clock = 0; const q = s => d?.querySelector(s), kit = () => Duel.kit;

  /* ---- the connection. It comes back by itself, the store tells everything once more ---- */
  const send = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  function connect() {
    clearTimeout(again); clearInterval(beat); const s = ws = new WebSocket(`${API.replace(/^http/, "ws")}/d/${code}/ws?id=${me()}&name=${encodeURIComponent(name())}`); let heard = Date.now();
    s.onopen = () => { tries = 0; if (sent.length) send({t:"got", r:round, i:sent}); if (mine.length || ms) send({t:"log", r:round, l:mine, ...(ms ? {ms} : {})}); beat = setInterval(() => { if (Date.now() - heard > 45000) { s.close(); return lost({}); } if (s.readyState === 1) s.send("ping"); }, 20000); };
    s.onmessage = e => { heard = Date.now(); if (e.data === "pong" || s !== ws) return; const m = JSON.parse(e.data); if (m.t === "a") { if (rival && m.r === round) rival.log.push(m.l); } else if (m.t === "got") { if (rival && m.r === round) theirs(m.i); } else if (m.t === "state") news(m); };
    const lost = s.onclose = e => { if (s !== ws || !code) return; ws = null; clearInterval(beat); if (e.code === 4000 || ++tries > 12) return fail(e.code === 4000 ? "Dieses Duell ist vorbei. Eröffne ein neues." : "Keine Verbindung. Bitte versuch es noch einmal."); st = st && {...st, lost:true}; draw(); again = setTimeout(connect, Math.min(4000, 400 * tries)); };
  }
  addEventListener("online", () => { if (code && !(ws?.readyState < 2)) connect(); }); document.addEventListener("visibilitychange", () => { if (!document.hidden && code && !(ws?.readyState < 2)) connect(); });
  function drop() { const s = ws; ws = null; code = ""; st = null; round = 0; clearTimeout(again); clearInterval(beat); clearInterval(clock); s?.close(); }
  async function ask(method, path, body) { try { const r = await fetch(API + path, {method, ...(body ? {body:JSON.stringify(body)} : {})}); return await r.json(); } catch { return {error:"net"}; } }
  const WHY = {gone:"Dieser Code gilt nicht. Eine Lobby ist 30 Minuten offen.", busy:"In diesem Duell sind schon zwei Spieler.", wait:"Zu viele falsche Codes. Bitte warte 15 Minuten.", net:"Keine Verbindung. Bitte versuch es noch einmal."};

  /* ---- what the store says ---- */
  function news(m) {
    const first = !st; st = m; const {you} = m;
    if (m.phase === "play" && m.round !== round) { if (m.in <= 0) { round = m.round; send({t:"quit"}); return draw(); } return count(m); } // the page was loaded again in the middle of a duel: that one is lost
    if (rival && m.round === round && you) { if (you.log.length >= rival.log.length) rival.log = you.log; rival.name = you.name; if (rival.team) theirs(you.got); rival.right = rival.log.filter(Duel.good).length; rival.out = you.out; const over = !rival.ms && !rival.gone && (you.ms || you.out); rival.ms = you.ms; if (you.out) rival.gone = true; if (over && ms) Duel.redo(); }
    if (!d && !first && you?.ready && m.phase !== "play" && !document.body.classList.contains("quiz") && kit().link() === m.quiz.page + m.quiz.query) lobby(); else draw(); // the other one wants a rematch
  }
  const theirs = is => { let n = 0; for (const i of is) { const k = rival.list[i], both = rival.mine.has(k); if (!k || rival.got.has(k) || both && rival.first) continue; rival.got.add(k); n++; if (!both) Duel.got(k); } if (n && ms) Duel.redo(); }; // together: what the other one has solved is solved here, too. Both at the same moment: it counts for the first player, on both sides
  function count(m) { // both are ready
    round = m.round; mine = []; sent = []; ms = 0; const end = performance.now() + m.in, k = kit(), keys = k.keys(), r = Duel.from(m.seed), mix = [...keys]; for (let i = mix.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [mix[i], mix[j]] = [mix[j], mix[i]]; }
    const list = k.row() ? k.inOrder(keys) : mix; rival = {live:true, team:m.team, first:!m.seat, list, got:new Set(), mine:new Set(), name:m.you?.name || "", seed:m.seed, keys:m.team && m.seat ? [...list].reverse() : list, /* together: one starts from the end */ solved(ks) { ks.forEach(k => rival.mine.add(k)); const is = ks.map(k => list.indexOf(k)).filter(i => i >= 0); if (is.length) { sent.push(...is); send({t:"got", r:round, i:is}); } }, log:[], right:0, ms:0, tell(l) { mine.push([mine.length, Math.round(l[1]), l[2]]); send({t:"a", r:round, l:mine.at(-1)}); }, done(o) { ms = Math.max(1, Math.round(o.ms)); send({t:"log", r:round, l:mine, ms}); }, quit() { send({t:"quit"}); }};
    if (!d) open(); let was = 0; clearInterval(clock); const step = () => { const left = end - performance.now(), n = Math.min(3, Math.ceil(left / 1000)); if (left <= 0) { clearInterval(clock); shut(); Duel.against(rival); return k.start(); } if (n !== was) { was = n; d.innerHTML = `<div class="count" role="timer" aria-live="assertive"><b>${n}</b><p>${!rival.name ? "Mach dich bereit" : rival.team ? `Zusammen mit ${esc(rival.name)}` : `Gegen ${esc(rival.name)}`}</p></div>`; } }; step(); clock = setInterval(step, 40);
  }

  /* ---- the lobby ---- */
  const address = () => `${root}learnable-overview.html#duel=${code}`, shut = () => { const e = d; d = null; e?.close(); };
  function open() { shut(); const e = Duel.box(""); e.classList.add("lobby"); e.addEventListener("close", () => { if (d !== e) return; d = null; if (st?.phase !== "play") { send({t:"quit"}); drop(); } else clearInterval(clock); }); d = e; return e; }
  function lobby() {
    const k = kit(), fits = !st || k.link() === st.quiz.page + st.quiz.query; if (!fits) return location.assign(`${st.quiz.page}${st.quiz.query}#duel=${code}`); // something else was played in between: back to the quiz of this duel
    open().innerHTML = `<button class="x" data-l="close" aria-label="Schließen">×</button><h2>${Duel.SWORDS}<span>Live-Duell</span></h2>${Duel.tags([k.title, ...k.tags()])}<div class="dinv" hidden></div>
      <div class="dteam" role="group" aria-label="Wie ihr spielt"><button data-t="">Gegeneinander</button><button data-t="1">Gemeinsam</button></div><div class="seats"><div class="seat"><input id="dname" type="text" maxlength="20" autocomplete="nickname" aria-label="Dein Name" placeholder="Dein Name" value="${esc(name())}"><span></span></div><div class="seat"><b></b><span></span></div></div><button class="btn main" data-l="ready">Bereit</button><p class="small soft dhint"></p>`;
    q("[data-l=close]").onclick = () => d.close(); q("#dname").onchange = e => { e.target.value = name(Duel.clean(e.target.value)); send({t:"name", v:name()}); }; q("#dname").onkeydown = e => { if (e.key === "Enter") e.target.blur(); };
    d.querySelectorAll("[data-t]").forEach(e => e.onclick = () => { if (st && !!e.dataset.t !== st.team) send({t:"team", v:!!e.dataset.t}); }); q("[data-l=ready]").onclick = () => { if (st) send({t:"ready", v:!st.me.ready}); }; draw();
  }
  function draw() {
    if (!q(".seats")) return; const [a, b] = d.querySelectorAll(".seat"), {me:i, you} = st || {}, inv = q(".dinv"), go = q("[data-l=ready]"), chip = (e, p, none) => { const s = e.querySelector("span"); s.className = p?.ready ? "yes" : ""; s.textContent = p ? p.on ? p.ready ? "Bereit" : "Nicht bereit" : "Offline" : none; };
    for (const e of d.querySelectorAll("[data-t]")) e.setAttribute("aria-pressed", !!e.dataset.t === !!st?.team); chip(a, i, "…"); b.classList.toggle("none", !you); b.querySelector("b").textContent = you ? you.name || "Dein Gegner" : "Warte auf den zweiten Spieler"; chip(b, you, ""); go.disabled = !i || !!st.lost; go.textContent = i?.ready ? "Nicht bereit" : "Bereit"; go.classList.toggle("main", !i?.ready); go.classList.toggle("nudge", !!you?.ready && !i?.ready);
    q(".dhint").textContent = st?.lost ? "Verbinde neu …" : i?.ready ? you ? "Es geht los, sobald beide bereit sind." : "Du bist bereit." : st?.team ? "Ihr löst das Quiz im Team, jeder von einem Ende aus." : "Gleiche Fragen für beide. Mehr richtige Antworten gewinnen."; inv.hidden = !code || !!you; if (code && inv.dataset.code !== code) {
      inv.dataset.code = code; inv.innerHTML = `<div class="cqr">${QR(address())}</div><div><p>Scanne den Code mit dem anderen Gerät oder tippe ihn auf der Startseite ein:</p><p class="ccode">${code.slice(0, 3)} ${code.slice(3)}</p><button class="btn" data-l="copy">Link kopieren</button></div>`; const c = q("[data-l=copy]"), words = `Live-Duell: ${[kit().title, ...kit().tags()].join(", ")}.`;
      if (navigator.share && matchMedia("(pointer:coarse)").matches) { c.textContent = "Link senden"; c.onclick = () => navigator.share({text:words, url:address()}).catch(() => {}); }
      else c.onclick = () => { const say = t => { c.textContent = t; setTimeout(() => c.textContent = "Link kopieren", 1600); }; (navigator.clipboard ? navigator.clipboard.writeText(`${words} ${address()}`) : Promise.reject()).then(() => say("Kopiert"), () => say("Hier nicht möglich")); };
    }
  }
  function fail(t) { drop(); shut(); const e = Duel.box(`<h2>${Duel.SWORDS}<span>Live-Duell</span></h2><p>${t}</p><div class="row"><button class="btn main">OK</button></div>`); e.querySelector("button").onclick = () => e.close(); }
  const reset = () => { drop(); rival = null; mine = []; sent = []; ms = 0; };
  async function host() { // for the quiz that is chosen right now
    reset(); lobby(); const e = d, k = kit(), keys = k.keys(), [page, query] = k.link().split(/(?=\?)/), r = await ask("POST", "/d", {page, query, title:k.title, what:k.tags(), n:keys.length, check:Duel.check(keys)}); if (d !== e) return; if (!r.code) return fail(WHY[r.error] || WHY.net); code = r.code; connect(); draw();
  }
  async function join(c) { // on a quiz, by its address
    reset(); lobby(); const e = d, r = await ask("GET", `/d/${c}?id=${me()}`); if (d !== e) return; if (!r.quiz) return fail(WHY[r.error] || WHY.net); if (r.quiz.check !== Duel.check(kit().keys())) return fail("Die beiden Geräte haben verschiedene Versionen dieser Karte. Bitte lade die Seite auf beiden neu."); code = c; connect();
  }
  async function find(c) { // on the start page: which quiz is it?
    const r = await ask("GET", `/d/${c}?id=${me()}`); if (r.quiz && CAT.maps.some(m => m.page === r.quiz.page)) { location.assign(`${r.quiz.page}${r.quiz.query}#duel=${c}`); return ""; } return WHY[r.error] || WHY.net;
  }
  function enter(c) { // the window on the start page
    const e = Duel.box(`<button class="x" aria-label="Schließen">×</button><h2>${Duel.SWORDS}<span>Einem Duell beitreten</span></h2><p>Tippe die sechs Ziffern vom anderen Gerät ein.</p><form><input id="dcode" type="text" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" aria-label="Code"><p class="small bad" role="status"></p><button class="btn main">Beitreten</button></form><p class="small soft">Duell eröffnen: Quiz wählen und „Duell“ drücken.</p>`), f = e.querySelector("#dcode"), say = e.querySelector("[role=status]");
    const go = async () => { const v = f.value.replace(/\D/g, ""); if (v.length !== 6 || f.disabled) return; f.disabled = true; say.textContent = ""; const t = await find(v); if (!e.isConnected) return; say.textContent = t; if (t) { f.disabled = false; f.select(); } };
    e.querySelector(".x").onclick = () => e.close(); e.querySelector("form").onsubmit = v => { v.preventDefault(); go(); }; f.oninput = go; if (c) { f.value = c; go(); } else f.focus();
  }
  const begin = () => { const c = /^#duel=(\d{6})$/.exec(location.hash); if (c && !Duel.kit) { history.replaceState(null, "", location.pathname + location.search); enter(c[1]); } }; // a quiz asks for it itself, see Duel.invited
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", begin); else setTimeout(begin); addEventListener("hashchange", begin);
  return {host, join, lobby, enter, reset, get socket() { return ws; }, get state() { return st; }, get code() { return code; }};
})();
